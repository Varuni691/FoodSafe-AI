
package food_safety_backend.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import food_safety_backend.dto.AiGradeRequest;
import food_safety_backend.dto.AiGradeResponse;
import food_safety_backend.service.AiPredictionService;

@RestController
@RequestMapping("/api/ai")
public class AiPredictionController {

    private final AiPredictionService aiPredictionService;

    public AiPredictionController(
            AiPredictionService aiPredictionService) {
        this.aiPredictionService = aiPredictionService;
    }

    @PostMapping("/predict-grade")
    public ResponseEntity<AiGradeResponse> predictGrade(
            @RequestBody AiGradeRequest request) {

        AiGradeResponse response =
                aiPredictionService.predictGrade(request);

        return ResponseEntity.ok(response);
    }
}
