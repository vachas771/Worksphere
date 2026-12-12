using ResolveX.Core.Rules;

namespace ResolveX.Tests.Rules;

public class AttachmentRulesTests
{
    [Theory]
    [InlineData(".png", "image/png")]
    [InlineData(".PDF", "application/pdf")]
    [InlineData(".jpg", "image/jpeg")]
    [InlineData(".txt", "text/plain")]
    public void Allowed_extensions_get_a_server_defined_content_type(string extension, string expected)
    {
        Assert.True(AttachmentRules.TryGetContentType(extension, out var contentType));
        Assert.Equal(expected, contentType);
    }

    [Theory]
    [InlineData(".exe")]
    [InlineData(".zip")]
    [InlineData(".html")]
    [InlineData(".svg")]
    [InlineData("")]
    public void Dangerous_or_unknown_extensions_are_rejected(string extension)
    {
        Assert.False(AttachmentRules.TryGetContentType(extension, out _));
    }

    [Fact]
    public void A_real_png_header_is_accepted()
    {
        var header = new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A };
        Assert.True(AttachmentRules.HasValidSignature(".png", header));
    }

    [Fact]
    public void A_text_file_renamed_to_png_is_rejected()
    {
        var header = "hello wo"u8.ToArray();
        Assert.False(AttachmentRules.HasValidSignature(".png", header));
    }

    [Fact]
    public void Text_files_have_no_signature_to_check()
    {
        Assert.True(AttachmentRules.HasValidSignature(".txt", "anything"u8.ToArray()));
    }

    [Fact]
    public void A_file_shorter_than_its_signature_is_rejected()
    {
        Assert.False(AttachmentRules.HasValidSignature(".pdf", new byte[] { 0x25 }));
    }
}