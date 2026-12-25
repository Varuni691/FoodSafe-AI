
package food_safety_backend.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.List;
import java.util.UUID;

import javax.imageio.ImageIO;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import food_safety_backend.entity.Evidence;
import food_safety_backend.service.EvidenceService;

@RestController
@RequestMapping("/api/evidence")
public class EvidenceController {

    private final EvidenceService evidenceService;

    private final Path uploadDirectory =
            Paths.get("uploads").toAbsolutePath().normalize();

    public EvidenceController(EvidenceService evidenceService) {
        this.evidenceService = evidenceService;
    }

    // Upload evidence image
    @PostMapping("/upload")
    public ResponseEntity<?> uploadEvidence(
            @RequestParam("file") MultipartFile file,
            @RequestParam("evidenceType") String evidenceType,
            @RequestParam(value = "vendorId", required = false) Long vendorId,
            @RequestParam(value = "complaintId", required = false) Long complaintId,
            @RequestParam(value = "inspectionId", required = false) Long inspectionId,
            @RequestParam(value = "uploadedBy", required = false) String uploadedBy) {

        if (file.isEmpty()) {
            return ResponseEntity.badRequest()
                    .body("Please select a file.");
        }

        // Limit image size to 5 MB
        if (file.getSize() > 5 * 1024 * 1024) {
            return ResponseEntity.badRequest()
                    .body("Image size must not exceed 5 MB.");
        }

        if (evidenceType == null || evidenceType.isBlank()) {
            return ResponseEntity.badRequest()
                    .body("Evidence type is required.");
        }

        String originalFileName = file.getOriginalFilename();

        if (originalFileName == null ||
                !originalFileName.toLowerCase()
                        .matches(".*\\.(jpg|jpeg|png)$")) {
            return ResponseEntity.badRequest()
                    .body("Only JPG, JPEG, and PNG files are allowed.");
        }

        // Verify that the uploaded content is an actual image
        try (var inputStream = file.getInputStream()) {
            if (ImageIO.read(inputStream) == null) {
                return ResponseEntity.badRequest()
                        .body("The uploaded file is not a valid image.");
            }
        } catch (IOException exception) {
            return ResponseEntity.badRequest()
                    .body("Unable to read the uploaded image.");
        }

        String storedFileName =
                UUID.randomUUID() + "_" +
                Paths.get(originalFileName).getFileName();

        Path destination =
                uploadDirectory.resolve(storedFileName).normalize();

        if (!destination.startsWith(uploadDirectory)) {
            return ResponseEntity.badRequest()
                    .body("Invalid file name.");
        }

        try {
            Files.createDirectories(uploadDirectory);

            Files.copy(file.getInputStream(), destination,
                    StandardCopyOption.REPLACE_EXISTING);

            Evidence evidence = new Evidence();

            evidence.setEvidenceType(evidenceType);
            evidence.setFileName(originalFileName);
            evidence.setFilePath(destination.toString());
            evidence.setVendorId(vendorId);
            evidence.setComplaintId(complaintId);
            evidence.setInspectionId(inspectionId);
            evidence.setUploadedBy(uploadedBy);

            Evidence savedEvidence =
                    evidenceService.saveEvidence(evidence);

            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(savedEvidence);

        } catch (IOException exception) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body("Unable to save the evidence file.");
        }
    }

    // Retrieve all evidence
    @GetMapping
    public List<Evidence> getAllEvidence() {
        return evidenceService.getAllEvidence();
    }

    // Retrieve evidence by ID
    @GetMapping("/{id}")
    public ResponseEntity<Evidence> getEvidenceById(
            @PathVariable Long id) {

        return evidenceService.getEvidenceById(id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // NEW: Retrieve and display evidence image
    @GetMapping("/{id}/image")
    public ResponseEntity<byte[]> getEvidenceImage(
            @PathVariable Long id) {

        try {
            var evidenceOptional = evidenceService.getEvidenceById(id);

            if (evidenceOptional.isEmpty()) {
                return ResponseEntity.notFound().build();
            }

            Evidence evidence = evidenceOptional.get();

            Path imagePath = Paths.get(evidence.getFilePath())
                    .toAbsolutePath()
                    .normalize();

            // Allow access only to files inside the uploads folder
            if (!imagePath.startsWith(uploadDirectory)) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).build();
            }

            if (!Files.exists(imagePath) || !Files.isRegularFile(imagePath)) {
                return ResponseEntity.notFound().build();
            }

            String contentType = Files.probeContentType(imagePath);

            if (contentType == null ||
                    !contentType.startsWith("image/")) {
                return ResponseEntity.status(HttpStatus.UNSUPPORTED_MEDIA_TYPE)
                        .build();
            }

            byte[] imageBytes = Files.readAllBytes(imagePath);

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                    .body(imageBytes);

        } catch (IOException | RuntimeException exception) {
            return ResponseEntity.internalServerError().build();
        }
    }

    // Retrieve evidence by vendor ID
    @GetMapping("/vendor/{vendorId}")
    public List<Evidence> getEvidenceByVendorId(
            @PathVariable Long vendorId) {

        return evidenceService.getEvidenceByVendorId(vendorId);
    }

    // Retrieve evidence by complaint ID
    @GetMapping("/complaint/{complaintId}")
    public List<Evidence> getEvidenceByComplaintId(
            @PathVariable Long complaintId) {

        return evidenceService.getEvidenceByComplaintId(complaintId);
    }

    // Retrieve evidence by inspection ID
    @GetMapping("/inspection/{inspectionId}")
    public List<Evidence> getEvidenceByInspectionId(
            @PathVariable Long inspectionId) {

        return evidenceService.getEvidenceByInspectionId(inspectionId);
    }

    // Delete evidence
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteEvidence(
            @PathVariable Long id) {

        boolean deleted = evidenceService.deleteEvidence(id);

        if (deleted) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}
