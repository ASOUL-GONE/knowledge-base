using System.Security.Cryptography;
using System.Text;

namespace KnowledgeBase.Api.Services;

public class FileStorageService : IFileStorageService
{
    private readonly IConfiguration _configuration;
    private readonly ILogger<FileStorageService> _logger;

    public FileStorageService(IConfiguration configuration, ILogger<FileStorageService> logger)
    {
        _configuration = configuration;
        _logger = logger;
    }

    public async Task<string> SaveFileAsync(IFormFile file, string folder, string fileName)
    {
        var basePath = _configuration["Files:StoragePath"]
            ?? Path.Combine(Directory.GetCurrentDirectory(), "..", "uploads");

        var folderPath = Path.Combine(basePath, folder);
        Directory.CreateDirectory(folderPath);

        var fullPath = Path.Combine(folderPath, fileName);

        await using var stream = new FileStream(fullPath, FileMode.Create);
        await file.CopyToAsync(stream);

        _logger.LogInformation("File saved: {FullPath}", fullPath);
        return Path.Combine(folder, fileName);
    }

    public async Task<bool> FileExistsAsync(string relativePath)
    {
        var fullPath = Path.Combine(_configuration["Files:StoragePath"]!, relativePath);
        return await Task.Run(() => File.Exists(fullPath));
    }

    public async Task DeleteFileAsync(string relativePath)
    {
        var fullPath = Path.Combine(_configuration["Files:StoragePath"]!, relativePath);
        if (await Task.Run(() => File.Exists(fullPath)))
        {
            await Task.Run(() => File.Delete(fullPath));
            _logger.LogInformation("File deleted: {FullPath}", fullPath);
        }
    }

    public async Task<string> ComputeChecksumAsync(string relativePath)
    {
        var fullPath = Path.Combine(_configuration["Files:StoragePath"]!, relativePath);
        
        if (!await Task.Run(() => File.Exists(fullPath)))
            throw new FileNotFoundException($"File not found: {fullPath}");

        using var md5 = MD5.Create();
        var hash = await Task.Run(() =>
        {
            using var stream = new FileStream(fullPath, FileMode.Open, FileAccess.Read);
            return md5.ComputeHash(stream);
        });

        var builder = new StringBuilder();
        foreach (var b in hash)
        {
            builder.Append(b.ToString("x2"));
        }

        return builder.ToString();
    }
}