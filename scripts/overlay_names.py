#!/usr/bin/env python3
import argparse
import io
import json
from reportlab.pdfgen import canvas
from pypdf import PdfReader, PdfWriter

FIELD_SCHEMA = [
    {"name": "First Name", "startX": 91, "y": 602, "boxWidth": 15.6, "maxChars": 18},
    {"name": "Last Name", "startX": 196.5, "y": 576, "boxWidth": 15.6, "maxChars": 18},
    {"name": "Address", "startX": 91, "y": 527, "boxWidth": 15.6, "maxChars": 30},
    {"name": "City", "startX": 62, "y": 493, "boxWidth": 15, "maxChars": 15},
    {"name": "Zip Code", "startX": 290, "y": 493, "boxWidth": 12, "maxChars": 10},
    {"name": "Male", "startX": 290, "y": 493, "type": "checkbox"},
    {"name": "Female", "startX": 183, "y": 247, "type": "checkbox"},
    {"name": "Care-of Yes", "startX": 395, "y": 350, "type": "checkbox"},
    {"name": "Care-of No", "startX": 25, "y": 350, "type": "checkbox"},
    {"name": "Phone Number", "startX": 130, "y": 460, "boxWidth": 12, "maxChars": 12},
    {"name": "Email", "startX": 90, "y": 430, "boxWidth": 12, "maxChars": 30},
    {"name": "Date of Birth", "startX": 130, "y": 400, "boxWidth": 12, "maxChars": 10},
    {"name": "Gender", "startX": 90, "y": 370, "boxWidth": 12, "maxChars": 10},
    {"name": "Eye Color", "startX": 90, "y": 340, "boxWidth": 12, "maxChars": 10},
    {"name": "Height", "startX": 90, "y": 310, "boxWidth": 12, "maxChars": 10},
]


def draw_box_text(c, text, start_x, y, box_width, max_chars, font_size=10):
    c.setFont("Helvetica", font_size)
    value = (text or "")[:max_chars]
    for i, ch in enumerate(value):
        c.drawString(start_x + (box_width * i), y, ch)


def draw_checkbox(c, start_x, y):
    c.setFont("Helvetica-Bold", 12)
    c.drawString(start_x, y, "X")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--payload", required=True)
    args = parser.parse_args()

    with open(args.payload, "r", encoding="utf-8") as f:
        payload = json.load(f)
    values = payload.get("values", {})
    checked = set(payload.get("checked", []))

    reader = PdfReader(args.input)
    writer = PdfWriter()

    first_page = reader.pages[0]
    width = float(first_page.mediabox.width)
    height = float(first_page.mediabox.height)

    packet = io.BytesIO()
    c = canvas.Canvas(packet, pagesize=(width, height))
    for field in FIELD_SCHEMA:
        name = field["name"]
        if field.get("type") == "checkbox":
            if name in checked:
                draw_checkbox(c, field["startX"], field["y"])
            continue
        if name in values:
            draw_box_text(
                c,
                values.get(name, ""),
                start_x=field["startX"],
                y=field["y"],
                box_width=field["boxWidth"],
                max_chars=field["maxChars"],
            )

    c.save()
    packet.seek(0)
    overlay_pdf = PdfReader(packet)
    first_page.merge_page(overlay_pdf.pages[0])

    writer.add_page(first_page)
    for page in reader.pages[1:]:
        writer.add_page(page)

    with open(args.output, "wb") as f:
        writer.write(f)


if __name__ == "__main__":
    main()
