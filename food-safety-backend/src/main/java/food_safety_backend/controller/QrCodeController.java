
package food_safety_backend.controller;

import java.io.IOException;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.google.zxing.WriterException;

import food_safety_backend.repository.VendorRepository;
import food_safety_backend.service.QrCodeService;

@RestController
@RequestMapping("/api/vendors")
public class QrCodeController {

    private final QrCodeService qrCodeService;
    private final VendorRepository vendorRepository;

    public QrCodeController(
            QrCodeService qrCodeService,
            VendorRepository vendorRepository) {

        this.qrCodeService = qrCodeService;
        this.vendorRepository = vendorRepository;
    }

    @GetMapping("/{vendorId}/qr-code")
    public ResponseEntity<byte[]> generateVendorQrCode(
            @PathVariable Long vendorId,
            HttpServletRequest request) {

        if (!vendorRepository.existsById(vendorId)) {
            return ResponseEntity.notFound().build();
        }

        try {
            String frontendUrl =
                    request.getScheme()
                    + "://"
                    + request.getServerName()
                    + ":5173";

            byte[] qrImage =
                    qrCodeService.generateQrCode(
                            vendorId,
                            frontendUrl
                    );

            return ResponseEntity.ok()
                    .header(
                            HttpHeaders.CONTENT_DISPOSITION,
                            "inline; filename=vendor-" + vendorId + "-qr.png"
                    )
                    .contentType(MediaType.IMAGE_PNG)
                    .body(qrImage);

        } catch (WriterException | IOException exception) {
            exception.printStackTrace();
            return ResponseEntity.internalServerError().build();
        }
    }
}
