
package food_safety_backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import food_safety_backend.entity.CitizenImageAssessment;

@Repository
public interface CitizenImageAssessmentRepository
        extends JpaRepository<CitizenImageAssessment, Long> {

    List<CitizenImageAssessment>
        findByUser_IdOrderByAssessedAtDesc(Long userId);

    Optional<CitizenImageAssessment>
        findByIdAndUser_Id(Long id, Long userId);
}
