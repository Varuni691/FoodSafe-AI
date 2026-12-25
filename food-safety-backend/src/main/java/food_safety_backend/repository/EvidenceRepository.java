
package food_safety_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import food_safety_backend.entity.Evidence;

@Repository
public interface EvidenceRepository
        extends JpaRepository<Evidence, Long> {

    // Retrieve evidence uploaded for a particular vendor
    List<Evidence> findByVendorId(Long vendorId);

    // Retrieve evidence linked to a complaint
    List<Evidence> findByComplaintId(Long complaintId);

    // Retrieve evidence linked to an inspection
    List<Evidence> findByInspectionId(Long inspectionId);

    // Check whether evidence exists for a vendor
    boolean existsByVendorId(Long vendorId);
}
