/** Chuẩn hóa chuỗi để tìm kiếm: viết thường + bỏ dấu tiếng Việt, đ→d (AT-31). */
export function foldText(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d");
}
