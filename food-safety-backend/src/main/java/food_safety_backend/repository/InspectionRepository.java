
package food_safety_backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import food_safety_backend.entity.Inspection;
import food_safety_backend.entity.User;

@Repository
public interface InspectionRepository
        extends JpaRepository<Inspection, Long> {

    // Find inspections by vendor
    List<Inspection> findByVendorId(Long vendorId);

    boolean existsByVendorId(Long vendorId);

    // Find inspections assigned to an inspector
    List<Inspection> findByAssignedInspector(User assignedInspector);
}
