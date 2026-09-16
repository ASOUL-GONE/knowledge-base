namespace KnowledgeBase.Api.Services;

public interface IFileStorageService
{
    /// <summary>Saves a file and returns the relative path.</summary>
    Task<string> SaveFileAsync(IFormFile file, string folder, string fileName);
    
    /// <summary>Checks if a file exists at the given relative path.</summary>
    Task<bool> FileExistsAsync(string relativePath);
    
    /// <summary>Deletes a file from disk.</summary>
    Task DeleteFileAsync(string relativePath);
    
    /// <summary>Returns MD5 checksum of a file.</summary>
    Task<string> ComputeChecksumAsync(string relativePath);
}