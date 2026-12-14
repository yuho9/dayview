package com.dayview.review;

import com.dayview.common.ApiException;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.util.Locale;
import javax.imageio.ImageIO;
import javax.imageio.stream.MemoryCacheImageInputStream;
import org.springframework.web.multipart.MultipartFile;

final class PhotoCodec {
    record Data(byte[] photo, byte[] thumbnail) {}

    static Data decode(MultipartFile file) {
        if (file.isEmpty() || file.getSize() > 5L * 1024 * 1024) throw ApiException.invalid("images");
        try (var stream = new MemoryCacheImageInputStream(file.getInputStream())) {
            var readers = ImageIO.getImageReaders(stream);
            if (!readers.hasNext()) throw ApiException.invalid("images");
            var reader = readers.next();
            try {
                String type = reader.getFormatName().toLowerCase(Locale.ROOT);
                if (!java.util.Set.of("png", "jpeg", "webp").contains(type)
                        || !("image/" + type).equalsIgnoreCase(file.getContentType()))
                    throw ApiException.invalid("images");
                reader.setInput(stream, true, true);
                int w = reader.getWidth(0), h = reader.getHeight(0);
                if (w <= 0 || h <= 0 || w > 8192 || h > 8192 || (long) w * h > 16000000)
                    throw ApiException.invalid("images");
                reader.addIIOReadWarningListener((source, message) -> { throw ApiException.invalid("images"); });
                BufferedImage source = reader.read(0);
                return new Data(render(source, 1600), render(source, 480));
            } finally {
                reader.dispose();
            }
        } catch (IOException | RuntimeException ex) {
            throw ApiException.invalid("images");
        }
    }

    private static byte[] render(BufferedImage source, int limit) throws IOException {
        double ratio = Math.min(1d, (double) limit / Math.max(source.getWidth(), source.getHeight()));
        int w = Math.max(1, (int) Math.round(source.getWidth() * ratio));
        int h = Math.max(1, (int) Math.round(source.getHeight() * ratio));
        var clean = new BufferedImage(w, h, BufferedImage.TYPE_INT_RGB);
        var g = clean.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BICUBIC);
            g.drawImage(source, 0, 0, w, h, Color.WHITE, null);
        } finally {
            g.dispose();
        }
        var out = new ByteArrayOutputStream();
        ImageIO.write(clean, "jpeg", out);
        return out.toByteArray();
    }
}
