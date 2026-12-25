
package food_safety_backend.service;

import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;

import food_safety_backend.dto.ComplaintClassificationRequest;
import food_safety_backend.dto.ComplaintClassificationResponse;

@Service
public class ComplaintClassificationService {

    private final RestTemplate restTemplate;

    private static final String AI_API_URL =
            "http://127.0.0.1:8001/classify-complaint";

    public ComplaintClassificationService() {
        this.restTemplate = new RestTemplate();
    }

    public ComplaintClassificationResponse classifyComplaint(
            ComplaintClassificationRequest request) {

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        HttpEntity<ComplaintClassificationRequest> entity =
                new HttpEntity<>(request, headers);

        ResponseEntity<ComplaintClassificationResponse> response =
                restTemplate.exchange(
                        AI_API_URL,
                        HttpMethod.POST,
                        entity,
                        ComplaintClassificationResponse.class
                );

        return response.getBody();
    }
}
