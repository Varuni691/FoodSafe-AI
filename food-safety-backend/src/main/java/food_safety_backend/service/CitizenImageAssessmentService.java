
package food_safety_backend.service;

import java.io.IOException;
import java.util.List;
import java.util.Map;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import food_safety_backend.entity.CitizenImageAssessment;
import food_safety_backend.entity.User;
import food_safety_backend.repository.CitizenImageAssessmentRepository;
import food_safety_backend.repository.UserRepository;

@Service
public class CitizenImageAssessmentService {

    private final CitizenImageAssessmentRepository assessmentRepository;
    private final UserRepository userRepository;
    private final RestClient restClient;
    private final ObjectMapper objectMapper;

    public CitizenImageAssessmentService(
            CitizenImageAssessmentRepository assessmentRepository,
            UserRepository userRepository,
            RestClient.Builder restClientBuilder,
            ObjectMapper objectMapper,
            @Value("${ai.service.url}") String aiServiceUrl) {

        this.assessmentRepository = assessmentRepository;
        this.userRepository = userRepository;
        this.objectMapper = objectMapper;

        this.restClient = restClientBuilder
                .baseUrl(aiServiceUrl)
                .build();
    }

    // Run the AI assessment and save the result for the authenticated citizen.
    public CitizenImageAssessment analyzeAndSaveAssessment(
            String authenticatedEmail,
            MultipartFile file) {

        User citizen = getCitizen(authenticatedEmail);

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please upload an image.");
        }

        String contentType = file.getContentType();

        if (contentType == null || !contentType.toLowerCase().startsWith("image/")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only image files are allowed.");
        }

        Map<String, Object> aiResult = callAiService(file);

        Object scoreValue = aiResult.get("risk_score");
        Object levelValue = aiResult.get("risk_level");

        if (!(scoreValue instanceof Number)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "AI service did not return a valid risk score.");
        }

        if (!(levelValue instanceof String)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "AI service did not return a valid risk level.");
        }

        double riskScore = ((Number) scoreValue).doubleValue();
        String riskLevel = ((String) levelValue).toUpperCase();

        if (riskScore < 0 || riskScore > 100) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "AI service returned a risk score outside the valid range.");
        }

        if (!riskLevel.matches("LOW|MEDIUM|HIGH")) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "AI service returned an invalid risk level.");
        }

        CitizenImageAssessment assessment =
                new CitizenImageAssessment();

        assessment.setUser(citizen);
        assessment.setImageFilename(getSafeFilename(file.getOriginalFilename()));
        assessment.setRiskScore(riskScore);
        assessment.setRiskLevel(riskLevel);

        Object recommendation = aiResult.get("recommendation");

        assessment.setRecommendation(
                recommendation instanceof String
                        ? (String) recommendation
                        : "Please follow the recommended food safety practices.");

        Object fusionMethod = aiResult.get("fusion_method");

        assessment.setExplanation(
                fusionMethod instanceof String
                        ? "Multimodal AI assessment. Fusion method: " + fusionMethod
                        : "Multimodal AI-generated food safety risk assessment.");

        try {
            assessment.setComponentScores(
                    objectMapper.writeValueAsString(aiResult));
        } catch (JsonProcessingException exception) {
            throw new ResponseStatusException(
                    HttpStatus.INTERNAL_SERVER_ERROR,
                    "Unable to store the AI assessment details.");
        }

        return assessmentRepository.save(assessment);
    }

    // Send the uploaded image to the Python FastAPI service.
    private Map<String, Object> callAiService(MultipartFile file) {

        try {
            ByteArrayResource imageResource =
                    new ByteArrayResource(file.getBytes()) {

                        @Override
                        public String getFilename() {
                            return getSafeFilename(file.getOriginalFilename());
                        }
                    };

            HttpHeaders imageHeaders = new HttpHeaders();

            imageHeaders.setContentType(
                    MediaType.parseMediaType(file.getContentType()));

            HttpEntity<ByteArrayResource> imagePart =
                    new HttpEntity<>(imageResource, imageHeaders);

            MultiValueMap<String, Object> requestBody =
                    new LinkedMultiValueMap<>();

            requestBody.add("file", imagePart);

            Map<String, Object> response = restClient.post()
                    .uri("/multimodal-risk-assessment")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(requestBody)
                    .retrieve()
                    .body(new ParameterizedTypeReference<Map<String, Object>>() {});

            if (response == null
                    || !Boolean.TRUE.equals(response.get("success"))) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "AI service could not complete the assessment.");
            }

            return response;

        } catch (RestClientResponseException exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "AI service returned an error. Please try again.");

        } catch (RestClientException exception) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Unable to connect to the Python AI service. Please check whether FastAPI is running.");

        } catch (IOException exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unable to read the uploaded image.");
        }
    }

    // Avoid storing an entire client-side file path in the database.
    private String getSafeFilename(String filename) {

        if (filename == null || filename.isBlank()) {
            return "uploaded-image";
        }

        String safeFilename = filename.replace("\\", "/");

        int lastSlash = safeFilename.lastIndexOf('/');

        if (lastSlash >= 0) {
            safeFilename = safeFilename.substring(lastSlash + 1);
        }

        if (safeFilename.length() > 255) {
            safeFilename = safeFilename.substring(
                    safeFilename.length() - 255);
        }

        return safeFilename;
    }

    // Retrieve only the authenticated citizen's assessment history.
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public List<CitizenImageAssessment> getMyAssessments(
            String authenticatedEmail) {

        User citizen = getCitizen(authenticatedEmail);

        return assessmentRepository
                .findByUser_IdOrderByAssessedAtDesc(citizen.getId());
    }

    // Retrieve one assessment only if it belongs to the authenticated citizen.
    @org.springframework.transaction.annotation.Transactional(readOnly = true)
    public CitizenImageAssessment getMyAssessment(
            Long assessmentId,
            String authenticatedEmail) {

        User citizen = getCitizen(authenticatedEmail);

        return assessmentRepository
                .findByIdAndUser_Id(assessmentId, citizen.getId())
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "Assessment not found."));
    }

    private User getCitizen(String email) {

        User citizen = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "User account not found."));

        if (!"CITIZEN".equalsIgnoreCase(citizen.getRole())) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "This feature is available only to citizens.");
        }

        return citizen;
    }
}