#!/usr/bin/env python3
import argparse
import fitz
from rapidocr_onnxruntime import RapidOCR


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--pdf", required=True)
    args = parser.parse_args()

    doc = fitz.open(args.pdf)
    ocr = RapidOCR()
    lines = []

    for page in doc:
        pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
        img_bytes = bytes(pix.tobytes("png"))
        result, _ = ocr(img_bytes)
        if result:
            for line in result:
                lines.append(line[1])

    print("\n".join(lines))


if __name__ == "__main__":
    main()
