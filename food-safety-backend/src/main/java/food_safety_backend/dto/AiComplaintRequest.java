package food_safety_backend.dto;

public class AiComplaintRequest {

    private String description;

    public AiComplaintRequest() {
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}