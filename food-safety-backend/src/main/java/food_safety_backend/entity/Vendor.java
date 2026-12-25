
package food_safety_backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "vendors")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class Vendor {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank(message = "Vendor name is required.")
    @Size(max = 100, message = "Vendor name cannot exceed 100 characters.")
    @Column(nullable = false)
    private String vendorName;

    @Size(max = 100, message = "Business name cannot exceed 100 characters.")
    @Column(length = 100)
    private String businessName;

    @Pattern(
        regexp = "^[0-9]{10}$",
        message = "Phone number must contain exactly 10 digits."
    )
    @Column(length = 10)
    private String phone;

    @Size(max = 255, message = "Address cannot exceed 255 characters.")
    @Column(length = 255)
    private String address;

    @Size(max = 50, message = "License number cannot exceed 50 characters.")
    @Column(length = 50)
    private String licenseNumber;

    @NotBlank(message = "Registration status is required.")
    @Pattern(
        regexp = "^(ACTIVE|PENDING|REJECTED)$",
        message = "Registration status must be ACTIVE, PENDING, or REJECTED."
    )
    @Column(length = 20, nullable = false)
    private String registrationStatus;

    @DecimalMin(
        value = "0.0",
        message = "Hygiene rating cannot be below 0."
    )
    @DecimalMax(
        value = "5.0",
        message = "Hygiene rating cannot exceed 5."
    )
    @Column
    private Double hygieneRating;
}
