
package food_safety_backend.controller;

import java.io.IOException;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/ai")
@PreAuthorize("hasAnyRole('CITIZEN', 'INSPECTOR')")
public class AIImageAnalysisController {

    private final RestClient restClient;

    public AIImageAnalysisController(
            RestClient.Builder restClientBuilder,
            @Value("${ai.service.url}") String aiServiceUrl) {

        this.restClient = restClientBuilder
                .baseUrl(aiServiceUrl)
                .build();
    }

    // Forward image analysis requests to the Python AI service.
    @PostMapping(
            value = "/image-analysis",
            consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> analyzeImage(
            @RequestParam("file") MultipartFile file) {

        if (file == null || file.isEmpty()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Please upload an image.");
        }

        String contentType = file.getContentType();

        if (contentType == null
                || !contentType.toLowerCase().startsWith("image/")) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only image files are allowed.");
        }

        try {
            ByteArrayResource imageResource =
                    new ByteArrayResource(file.getBytes()) {

                        @Override
                        public String getFilename() {
                            return getSafeFilename(
                                    file.getOriginalFilename());
                        }
                    };

            HttpHeaders imageHeaders = new HttpHeaders();

            imageHeaders.setContentType(
                    MediaType.parseMediaType(contentType));

            HttpEntity<ByteArrayResource> imagePart =
                    new HttpEntity<>(imageResource, imageHeaders);

            MultiValueMap<String, Object> requestBody =
                    new LinkedMultiValueMap<>();

            requestBody.add("file", imagePart);

            Map<String, Object> response = restClient.post()
                    .uri("/analyze-image")
                    .contentType(MediaType.MULTIPART_FORM_DATA)
                    .body(requestBody)
                    .retrieve()
                    .body(
                            new ParameterizedTypeReference<
                                    Map<String, Object>>() {});

            if (response == null
                    || !Boolean.TRUE.equals(response.get("success"))) {

                throw new ResponseStatusException(
                        HttpStatus.BAD_GATEWAY,
                        "The AI service returned an invalid response.");
            }

            return ResponseEntity.ok(response);

        } catch (RestClientResponseException exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_GATEWAY,
                    "The Python AI service returned an error.");

        } catch (RestClientException exception) {

            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Unable to connect to the Python AI service. Check whether FastAPI is running.");

        } catch (IOException exception) {

            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Unable to read the uploaded image.");
        }
    }

    private String getSafeFilename(String filename) {

        if (filename == null || filename.isBlank()) {
            return "uploaded-image";
        }

        String safeFilename = filename.replace("\\", "/");

        int lastSlash = safeFilename.lastIndexOf('/');

        if (lastSlash >= 0) {
            safeFilename = safeFilename.substring(lastSlash + 1);
        }

        return safeFilename;
    }
}
