
package food_safety_backend.controller;

import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import food_safety_backend.dto.CitizenImageAssessmentResponse;
import food_safety_backend.entity.CitizenImageAssessment;
import food_safety_backend.service.CitizenImageAssessmentService;

@RestController
@RequestMapping("/api/citizen/image-assessments")
@PreAuthorize("hasRole('CITIZEN')")
public class CitizenImageAssessmentController {

    private final CitizenImageAssessmentService assessmentService;

    public CitizenImageAssessmentController(
            CitizenImageAssessmentService assessmentService) {

        this.assessmentService = assessmentService;
    }

    // Upload an image, run multimodal AI assessment, and save the result.
    @PostMapping(
            value = "/analyze",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<CitizenImageAssessmentResponse> analyzeImage(
            @RequestParam("file") MultipartFile file,
            Authentication authentication) {

        CitizenImageAssessment saved =
                assessmentService.analyzeAndSaveAssessment(
                        authentication.getName(),
                        file);

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(new CitizenImageAssessmentResponse(saved));
    }

    // Get assessment history belonging to the logged-in citizen.
    @GetMapping
    public ResponseEntity<List<CitizenImageAssessmentResponse>>
            getMyAssessments(Authentication authentication) {

        List<CitizenImageAssessmentResponse> assessments =
                assessmentService
                        .getMyAssessments(authentication.getName())
                        .stream()
                        .map(CitizenImageAssessmentResponse::new)
                        .toList();

        return ResponseEntity.ok(assessments);
    }

    // Get one assessment only if it belongs to the logged-in citizen.
    @GetMapping("/{id}")
    public ResponseEntity<CitizenImageAssessmentResponse>
            getMyAssessment(
                    @PathVariable Long id,
                    Authentication authentication) {

        CitizenImageAssessment assessment =
                assessmentService.getMyAssessment(
                        id,
                        authentication.getName());

        return ResponseEntity.ok(
                new CitizenImageAssessmentResponse(assessment));
    }
}
