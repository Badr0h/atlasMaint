package ma.emsi.atlasmaint.workorder;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "failure_codes")
public class FailureCode {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 32)
    private String code;

    @Column(nullable = false, length = 160)
    private String label;

    @Column(nullable = false, length = 32)
    private String category;

    public Long getId() { return id; }
    public String getCode() { return code; }
    public String getLabel() { return label; }
    public String getCategory() { return category; }
}
