
package food_safety_backend.entity;

import java.time.LocalDate;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.*;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "inspections")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Inspection {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotNull(message = "Vendor is required.")
    @ManyToOne(optional = false)
    @JoinColumn(name = "vendor_id", nullable = false)
    private Vendor vendor;

    // Link inspection to an actual inspector account
    @ManyToOne
    @JoinColumn(name = "inspector_id")
    @JsonIgnoreProperties({"password"})
    private User assignedInspector;

    
    @Size(max = 100, message = "Inspector name cannot exceed 100 characters.")
    @Column(nullable = false)
    private String inspectorName;

    @NotNull(message = "Inspection date is required.")
    private LocalDate inspectionDate;

    @NotBlank(message = "Inspection observations are required.")
    @Size(max = 1000, message = "Observations cannot exceed 1000 characters.")
    @Column(length = 1000)
    private String observations;

    @NotNull(message = "Hygiene score is required.")
    @DecimalMin(value = "0.0", message = "Hygiene score cannot be below 0.")
    @DecimalMax(value = "100.0", message = "Hygiene score cannot exceed 100.")
    private Double hygieneScore;

    @NotBlank(message = "Inspection status is required.")
    private String status;
}
