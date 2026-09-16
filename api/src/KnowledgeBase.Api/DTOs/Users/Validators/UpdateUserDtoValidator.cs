using FluentValidation;

namespace KnowledgeBase.Api.DTOs.Users.Validators;

public class UpdateUserDtoValidator : AbstractValidator<UpdateUserDto>
{
    public UpdateUserDtoValidator()
    {
        RuleFor(x => x.Name).NotEmpty().Length(2, 255);
    }
}