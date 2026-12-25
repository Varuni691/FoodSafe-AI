
package food_safety_backend.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import food_safety_backend.entity.RiskAssessment;
import food_safety_backend.service.RiskAssessmentService;

@RestController
@RequestMapping("/api/risk-assessments")
public class RiskAssessmentController {

    private final RiskAssessmentService riskAssessmentService;

    public RiskAssessmentController(
            RiskAssessmentService riskAssessmentService) {
        this.riskAssessmentService = riskAssessmentService;
    }

    // Create a risk assessment
    @PostMapping
    public ResponseEntity<RiskAssessment> createRiskAssessment(
            @RequestParam Long vendorId,
            @Valid @RequestBody RiskAssessment riskAssessment) {

        RiskAssessment savedAssessment =
                riskAssessmentService.createRiskAssessment(
                        riskAssessment, vendorId);

        return new ResponseEntity<>(
                savedAssessment, HttpStatus.CREATED);
    }

    // Get all risk assessments
    @GetMapping
    public List<RiskAssessment> getAllRiskAssessments() {
        return riskAssessmentService.getAllRiskAssessments();
    }

    // Get risk assessment by ID
    @GetMapping("/{id}")
    public ResponseEntity<RiskAssessment> getRiskAssessmentById(
            @PathVariable Long id) {

        return riskAssessmentService.getRiskAssessmentById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // Get risk assessments by vendor ID
    @GetMapping("/vendor/{vendorId}")
    public List<RiskAssessment> getRiskAssessmentsByVendorId(
            @PathVariable Long vendorId) {

        return riskAssessmentService
                .getRiskAssessmentsByVendorId(vendorId);
    }

    // Delete risk assessment
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteRiskAssessment(
            @PathVariable Long id) {

        boolean deleted =
                riskAssessmentService.deleteRiskAssessment(id);

        if (deleted) {
            return ResponseEntity.noContent().build();
        }

        return ResponseEntity.notFound().build();
    }
}
