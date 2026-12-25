
package food_safety_backend.dto;

public class AiGradeRequest {

    private String borough;
    private String cuisine;
    private String inspection_type;

    private int violation_count;
    private int critical_violation_count;
    private int non_critical_violation_count;

    private int inspection_year;
    private int inspection_month;

    public AiGradeRequest() {
    }

    public String getBorough() {
        return borough;
    }

    public void setBorough(String borough) {
        this.borough = borough;
    }

    public String getCuisine() {
        return cuisine;
    }

    public void setCuisine(String cuisine) {
        this.cuisine = cuisine;
    }

    public String getInspection_type() {
        return inspection_type;
    }

    public void setInspection_type(String inspection_type) {
        this.inspection_type = inspection_type;
    }

    public int getViolation_count() {
        return violation_count;
    }

    public void setViolation_count(int violation_count) {
        this.violation_count = violation_count;
    }

    public int getCritical_violation_count() {
        return critical_violation_count;
    }

    public void setCritical_violation_count(int critical_violation_count) {
        this.critical_violation_count = critical_violation_count;
    }

    public int getNon_critical_violation_count() {
        return non_critical_violation_count;
    }

    public void setNon_critical_violation_count(int non_critical_violation_count) {
        this.non_critical_violation_count = non_critical_violation_count;
    }

    public int getInspection_year() {
        return inspection_year;
    }

    public void setInspection_year(int inspection_year) {
        this.inspection_year = inspection_year;
    }

    public int getInspection_month() {
        return inspection_month;
    }

    public void setInspection_month(int inspection_month) {
        this.inspection_month = inspection_month;
    }
}
