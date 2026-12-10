/**
 * Danh sách ngân hàng Việt Nam kèm mã BIN NAPAS (6 chữ số) dùng cho VietQR.
 * Nguồn: bảng mã BIN NAPAS/VietQR. Dùng để render bộ chọn ngân hàng thay cho
 * việc gõ tay mã BIN (dễ sai). Giá trị lưu vẫn là `bin` 6 chữ số.
 *
 * `code` là mã viết tắt VietQR, dùng để lấy logo từ CDN VietQR
 * (`https://api.vietqr.io/img/<code>.png`). Logo cần mạng; bộ chọn có phương án
 * dự phòng hiển thị chữ viết tắt khi tải logo thất bại.
 */
export interface BankOption {
  bin: string; // mã BIN NAPAS, 6 chữ số
  code: string; // mã viết tắt VietQR (cho URL logo)
  shortName: string; // tên gọi tắt phổ biến
  name: string; // tên đầy đủ
}

/** URL logo ngân hàng trên CDN VietQR (PNG nền trong suốt). */
export function bankLogoUrl(code: string): string {
  return `https://api.vietqr.io/img/${code}.png`;
}

/** Sắp xếp các ngân hàng phổ biến nhất lên đầu cho dễ chọn. */
export const VIETNAM_BANKS: readonly BankOption[] = [
  { bin: "970436", code: "VCB", shortName: "Vietcombank", name: "NH TMCP Ngoại thương Việt Nam" },
  { bin: "970415", code: "ICB", shortName: "VietinBank", name: "NH TMCP Công thương Việt Nam" },
  { bin: "970418", code: "BIDV", shortName: "BIDV", name: "NH TMCP Đầu tư và Phát triển Việt Nam" },
  { bin: "970405", code: "VBA", shortName: "Agribank", name: "NH NN&PTNT Việt Nam" },
  { bin: "970407", code: "TCB", shortName: "Techcombank", name: "NH TMCP Kỹ thương Việt Nam" },
  { bin: "970422", code: "MB", shortName: "MB", name: "NH TMCP Quân đội" },
  { bin: "970416", code: "ACB", shortName: "ACB", name: "NH TMCP Á Châu" },
  { bin: "970432", code: "VPB", shortName: "VPBank", name: "NH TMCP Việt Nam Thịnh Vượng" },
  { bin: "970423", code: "TPB", shortName: "TPBank", name: "NH TMCP Tiên Phong" },
  { bin: "970403", code: "STB", shortName: "Sacombank", name: "NH TMCP Sài Gòn Thương Tín" },
  { bin: "970437", code: "HDB", shortName: "HDBank", name: "NH TMCP Phát triển TP.HCM" },
  { bin: "970441", code: "VIB", shortName: "VIB", name: "NH TMCP Quốc tế Việt Nam" },
  { bin: "970443", code: "SHB", shortName: "SHB", name: "NH TMCP Sài Gòn - Hà Nội" },
  { bin: "970431", code: "EIB", shortName: "Eximbank", name: "NH TMCP Xuất Nhập khẩu Việt Nam" },
  { bin: "970448", code: "OCB", shortName: "OCB", name: "NH TMCP Phương Đông" },
  { bin: "970426", code: "MSB", shortName: "MSB", name: "NH TMCP Hàng Hải Việt Nam" },
  { bin: "970440", code: "SEAB", shortName: "SeABank", name: "NH TMCP Đông Nam Á" },
  { bin: "970449", code: "LPB", shortName: "LPBank", name: "NH TMCP Lộc Phát Việt Nam" },
  { bin: "970409", code: "BAB", shortName: "BacABank", name: "NH TMCP Bắc Á" },
  { bin: "970412", code: "PVCB", shortName: "PVcomBank", name: "NH TMCP Đại chúng Việt Nam" },
  { bin: "970428", code: "NAB", shortName: "NamABank", name: "NH TMCP Nam Á" },
  { bin: "970427", code: "VAB", shortName: "VietABank", name: "NH TMCP Việt Á" },
  { bin: "970429", code: "SCB", shortName: "SCB", name: "NH TMCP Sài Gòn" },
  { bin: "970400", code: "SGICB", shortName: "SaigonBank", name: "NH TMCP Sài Gòn Công thương" },
  { bin: "970425", code: "ABB", shortName: "ABBANK", name: "NH TMCP An Bình" },
  { bin: "970430", code: "PGB", shortName: "PGBank", name: "NH TMCP Thịnh vượng và Phát triển" },
  { bin: "970433", code: "VBB", shortName: "VietBank", name: "NH TMCP Việt Nam Thương Tín" },
  { bin: "970438", code: "BVB", shortName: "BaoVietBank", name: "NH TMCP Bảo Việt" },
  { bin: "970419", code: "NCB", shortName: "NCB", name: "NH TMCP Quốc Dân" },
  { bin: "970452", code: "KLB", shortName: "KienLongBank", name: "NH TMCP Kiên Long" },
  { bin: "970424", code: "SHBVN", shortName: "ShinhanBank", name: "NH TNHH MTV Shinhan Việt Nam" },
  { bin: "970457", code: "WVN", shortName: "Woori", name: "NH TNHH MTV Woori Việt Nam" },
  { bin: "970434", code: "IVB", shortName: "IndovinaBank", name: "NH TNHH Indovina" },
  { bin: "970406", code: "DOB", shortName: "DongABank", name: "NH TMCP Đông Á" },
  { bin: "970408", code: "GPB", shortName: "GPBank", name: "NH TM TNHH MTV Dầu khí Toàn cầu" },
  { bin: "970414", code: "OCEANBANK", shortName: "OceanBank", name: "NH TM TNHH MTV Đại Dương" },
  { bin: "970421", code: "VRB", shortName: "VRB", name: "NH Liên doanh Việt - Nga" },
  { bin: "970439", code: "PBVN", shortName: "PublicBank", name: "NH TNHH MTV Public Việt Nam" },
  { bin: "970442", code: "HLBVN", shortName: "HongLeong", name: "NH TNHH MTV Hong Leong Việt Nam" },
  { bin: "970410", code: "SCVN", shortName: "StandardChartered", name: "NH TNHH MTV Standard Chartered VN" },
] as const;

/** Tra ngân hàng theo mã BIN (undefined nếu không có trong danh sách). */
export function findBankByBin(bin: string): BankOption | undefined {
  return VIETNAM_BANKS.find((b) => b.bin === bin);
}
