package ma.emsi.atlasmaint.asset;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "equipment_models")
public class EquipmentModel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String manufacturer;

    @Column(nullable = false, length = 120)
    private String reference;

    @Column(nullable = false, length = 32)
    private String category;

    public Long getId() { return id; }
    public String getManufacturer() { return manufacturer; }
    public void setManufacturer(String manufacturer) { this.manufacturer = manufacturer; }
    public String getReference() { return reference; }
    public void setReference(String reference) { this.reference = reference; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }

    public String label() {
        return manufacturer + " " + reference;
    }
}
