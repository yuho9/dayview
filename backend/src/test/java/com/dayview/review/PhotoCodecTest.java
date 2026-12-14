package com.dayview.review;

import com.dayview.common.ApiException;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import static org.junit.jupiter.api.Assertions.*;

class PhotoCodecTest {
    @Test
    void transparentPngIsRedrawnAsJpegWithBoundedPreview() throws Exception {
        var data = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(1800, 900, BufferedImage.TYPE_INT_ARGB), "png", data);
        var file = new MockMultipartFile("files", "../unsafe.png", "image/png", data.toByteArray());
        var result = PhotoCodec.decode(file);
        assertEquals(0xff, result.photo()[0] & 255);
        assertEquals(0xd8, result.photo()[1] & 255);
        assertEquals(1600, ImageIO.read(new ByteArrayInputStream(result.photo())).getWidth());
        assertEquals(480, ImageIO.read(new ByteArrayInputStream(result.thumbnail())).getWidth());
    }

    @Test
    void invalidImageWithPngSignatureIsRejected() {
        byte[] bytes = {(byte) 137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3};
        var fake = new MockMultipartFile("files", "valid.png", "image/png", bytes);
        assertThrows(ApiException.class, () -> PhotoCodec.decode(fake));
    }
}
