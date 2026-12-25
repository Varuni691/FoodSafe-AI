
package food_safety_backend.service;

import java.util.Map;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.core.ParameterizedTypeReference;

import food_safety_backend.dto.AiGradeRequest;
import food_safety_backend.dto.AiGradeResponse;
import food_safety_backend.dto.AiComplaintRequest;

@Service
public class AiPredictionService {

    private final RestTemplate restTemplate;

    private static final String AI_GRADE_URL =
            "http://127.0.0.1:8001/predict-grade";

    private static final String AI_COMPLAINT_URL =
            "http://127.0.0.1:8001/classify-complaint";

    public AiPredictionService() {
        this.restTemplate = new RestTemplate();
    }

    // Existing inspection grade prediction
    public AiGradeResponse predictGrade(AiGradeRequest request) {

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<AiGradeRequest> entity =
                new HttpEntity<>(request, headers);

        ResponseEntity<AiGradeResponse> response =
                restTemplate.exchange(
                        AI_GRADE_URL,
                        HttpMethod.POST,
                        entity,
                        AiGradeResponse.class
                );

        return response.getBody();
    }

    // New complaint classification using BERT
    public Map<String, Object> classifyComplaint(
            AiComplaintRequest request) {

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<AiComplaintRequest> entity =
                new HttpEntity<>(request, headers);

        ResponseEntity<Map<String, Object>> response =
                restTemplate.exchange(
                        AI_COMPLAINT_URL,
                        HttpMethod.POST,
                        entity,
                        new ParameterizedTypeReference<Map<String, Object>>() {}
                );

        return response.getBody();
    }
}
