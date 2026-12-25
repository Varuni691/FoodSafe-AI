
package food_safety_backend.controller;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import org.springframework.security.access.prepost.PreAuthorize;

import food_safety_backend.entity.Vendor;
import food_safety_backend.entity.Inspection;
import food_safety_backend.service.VendorService;
import food_safety_backend.service.InspectionService;

@RestController
@RequestMapping("/api/vendors")
@CrossOrigin(origins = "*")
public class VendorController {

    private final VendorService vendorService;
    private final InspectionService inspectionService;

    public VendorController(
            VendorService vendorService,
            InspectionService inspectionService) {

        this.vendorService = vendorService;
        this.inspectionService = inspectionService;
    }

    // ADMIN and AUTHORITY can register vendors
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY')")
    @PostMapping
    public Vendor registerVendor(@Valid @RequestBody Vendor vendor) {
        return vendorService.registerVendor(vendor);
    }

    // ADMIN and AUTHORITY can update vendor details
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY')")
    @PutMapping("/{id}")
    public Vendor updateVendor(
            @PathVariable Long id,
            @Valid @RequestBody Vendor vendor) {

        return vendorService.updateVendor(id, vendor);
    }

    // ADMIN, AUTHORITY and INSPECTOR can view all vendors
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY', 'INSPECTOR')")
    @GetMapping
    public List<Vendor> getAllVendors() {
        return vendorService.getAllVendors();
    }

    // ADMIN, AUTHORITY and INSPECTOR can view one vendor
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY', 'INSPECTOR')")
    @GetMapping("/{id}")
    public Vendor getVendorById(@PathVariable Long id) {
        return vendorService.getVendorById(id);
    }

    // ADMIN and AUTHORITY can delete vendors
    @PreAuthorize("hasAnyRole('ADMIN', 'AUTHORITY')")
    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteVendor(@PathVariable Long id) {

        vendorService.deleteVendor(id);

        return ResponseEntity.ok("Vendor deleted successfully.");
    }

    // Public QR verification - no login required
    @GetMapping("/{vendorId}/verify")
    public ResponseEntity<?> verifyVendor(@PathVariable Long vendorId) {

        try {
            Vendor vendor = vendorService.getVendorById(vendorId);

            Map<String, Object> details = new LinkedHashMap<>();

            details.put("vendorId", vendor.getId());
            details.put("vendorName", vendor.getVendorName());
            details.put("businessName", vendor.getBusinessName());
            details.put("licenseNumber", vendor.getLicenseNumber());
            details.put("registrationStatus", vendor.getRegistrationStatus());
            details.put("hygieneRating", vendor.getHygieneRating());

            List<Inspection> inspections =
                    inspectionService.getInspectionsByVendorId(vendorId);

            if (!inspections.isEmpty()) {

                Inspection latestInspection = inspections.stream()
                        .filter(i -> i.getInspectionDate() != null)
                        .max((a, b) -> a.getInspectionDate()
                                .compareTo(b.getInspectionDate()))
                        .orElse(null);

                if (latestInspection != null) {

                    details.put("lastInspectionDate",
                            latestInspection.getInspectionDate());

                    details.put("lastHygieneScore",
                            latestInspection.getHygieneScore());

                    details.put("lastInspector",
                            latestInspection.getInspectorName());

                    details.put("lastInspectionStatus",
                            latestInspection.getStatus());
                }

            } else {

                details.put("lastInspectionDate", null);
                details.put("lastHygieneScore", null);
                details.put("lastInspector", null);
                details.put("lastInspectionStatus", "NO_INSPECTION");
            }

            return ResponseEntity.ok(details);

        } catch (RuntimeException exception) {

            return ResponseEntity.notFound().build();
        }
    }
}
