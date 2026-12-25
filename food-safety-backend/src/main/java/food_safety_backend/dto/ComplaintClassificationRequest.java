
package food_safety_backend.dto;

public class ComplaintClassificationRequest {

    private String description;

    public ComplaintClassificationRequest() {
    }

    public ComplaintClassificationRequest(String description) {
        this.description = description;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
