using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using UniversiteYoklamaAPI.DTOs;

namespace UniversiteYoklamaAPI.Filters
{
    /// <summary>
    /// Tüm controller action'larında otomatik ModelState doğrulaması yapar.
    /// Geçersiz model state durumunda tutarlı ApiResponseDto hata yanıtı döner.
    /// </summary>
    public class ValidateModelStateFilter : ActionFilterAttribute
    {
        public override void OnActionExecuting(ActionExecutingContext context)
        {
            if (!context.ModelState.IsValid)
            {
                var errors = context.ModelState.Values
                    .SelectMany(v => v.Errors)
                    .Select(e => e.ErrorMessage)
                    .Where(m => !string.IsNullOrWhiteSpace(m))
                    .ToList();

                var errorMessage = errors.Count > 0
                    ? string.Join("; ", errors)
                    : "Geçersiz istek verisi.";

                context.Result = new BadRequestObjectResult(
                    ApiResponseDto<object>.ErrorResult(errorMessage));
            }
        }
    }
}
