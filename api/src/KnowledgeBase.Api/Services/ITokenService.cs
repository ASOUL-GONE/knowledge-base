using KnowledgeBase.Api.DTOs.Auth;

namespace KnowledgeBase.Api.Services;

public interface ITokenService
{
    AuthResponseDto GenerateToken(Models.User user);
}