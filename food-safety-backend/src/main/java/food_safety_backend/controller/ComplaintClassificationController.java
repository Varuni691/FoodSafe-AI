
package food_safety_backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import food_safety_backend.dto.ComplaintClassificationRequest;
import food_safety_backend.dto.ComplaintClassificationResponse;
import food_safety_backend.service.ComplaintClassificationService;

@RestController
@RequestMapping("/api/ai")
public class ComplaintClassificationController {

    private final ComplaintClassificationService classificationService;

    public ComplaintClassificationController(
            ComplaintClassificationService classificationService) {
        this.classificationService = classificationService;
    }

    @PostMapping("/classify-complaint")
    public ResponseEntity<ComplaintClassificationResponse> classifyComplaint(
            @RequestBody ComplaintClassificationRequest request) {

        ComplaintClassificationResponse response =
                classificationService.classifyComplaint(request);

        return ResponseEntity.ok(response);
    }
}