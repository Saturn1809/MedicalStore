import { Types } from "mongoose";
import { describe, expect, it } from "vitest";
import { toPublicMedicineDto } from "../../src/modules/public/public.service";
import { paiseToRupees, rupeesToPaise } from "../../src/utils/money";

describe("money conversion and public medicine field mapping", () => {
  it("converts rupees to integer paise and back accurately", () => {
    expect(rupeesToPaise("30.91")).toBe(3091);
    expect(rupeesToPaise(24.5)).toBe(2450);
    expect(rupeesToPaise(0)).toBe(0);
    expect(paiseToRupees(3091)).toBe("30.91");
    expect(paiseToRupees(5)).toBe("0.05");

    expect(() => rupeesToPaise("-1.00")).toThrow();
    expect(() => rupeesToPaise("10.123")).toThrow();
    expect(() => paiseToRupees(-5)).toThrow();
  });

  it("maps retail vs hospital and showQuantity visibility strictly", () => {
    const sampleDoc = {
      _id: new Types.ObjectId(),
      sku: "DOLO-650",
      brandName: "Dolo 650",
      genericName: "Paracetamol 650mg",
      manufacturer: "Micro Labs",
      strength: "650mg",
      form: "Tablet",
      packSize: "15s",
      quantity: 12,
      ptrPaise: 2450,
      ptcPaise: 3091,
      image: null,
    };

    const retailHidden = toPublicMedicineDto(sampleDoc, {
      storeType: "retail",
      showQuantity: false,
    });
    expect(retailHidden.inStock).toBe(true);
    expect("quantity" in retailHidden).toBe(false);
    expect("ptrPaise" in retailHidden).toBe(false);
    expect("ptcPaise" in retailHidden).toBe(false);

    const hospitalShown = toPublicMedicineDto(sampleDoc, {
      storeType: "hospital",
      showQuantity: true,
    });
    expect(hospitalShown.inStock).toBe(true);
    expect(hospitalShown.quantity).toBe(12);
    expect(hospitalShown.ptrPaise).toBe(2450);
    expect(hospitalShown.ptcPaise).toBe(3091);
  });
});
