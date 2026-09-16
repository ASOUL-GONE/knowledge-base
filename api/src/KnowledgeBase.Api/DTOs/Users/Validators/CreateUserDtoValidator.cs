using FluentValidation;

namespace KnowledgeBase.Api.DTOs.Users.Validators;

public class CreateUserDtoValidator : AbstractValidator<CreateUserDto>
{
    public CreateUserDtoValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(255);

        RuleFor(x => x.Name).NotEmpty().Length(2, 255);

        RuleFor(x => x.Password).NotEmpty().MinimumLength(8)
            .Matches("[A-Z]").WithMessage("Password must contain an uppercase letter.")
            .Matches("[a-z]").WithMessage("Password must contain a lowercase letter.")
            .Matches("[0-9]").WithMessage("Password must contain a digit.");

        RuleFor(x => x.Role)
            .Must(r => r is "user" or "admin")
            .WithMessage("Role must be 'user' or 'admin'. Only a global admin can create admins.");
    }
}