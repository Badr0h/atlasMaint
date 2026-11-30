package ma.emsi.atlasmaint.user;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface UserAccountRepository extends JpaRepository<UserAccount, Long> {

    Optional<UserAccount> findByEmailIgnoreCase(String email);

    @Query("select distinct u from UserAccount u join u.roles r where r.code = :code and u.active = true order by u.fullName")
    List<UserAccount> findActiveByRole(String code);

    List<UserAccount> findAllByOrderByFullNameAsc();
}
