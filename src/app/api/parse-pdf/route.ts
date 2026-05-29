import { NextRequest, NextResponse } from "next/server";
import { resolve } from "path";
import { pathToFileURL } from "url";
import * as pdfjsLib from "pdfjs-dist/legacy/build/pdf.mjs";

const workerPath = pathToFileURL(
  resolve(process.cwd(), "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs")
).href;
pdfjsLib.GlobalWorkerOptions.workerSrc = workerPath;

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("pdf") as File;

    if (!file) {
      return NextResponse.json(
        { error: "No file uploaded" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();

    const pdf = await pdfjsLib.getDocument({
      data: arrayBuffer,
    }).promise;

    let text = "";

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();

      text += content.items
        .map((item: any) => item.str)
        .join(" ");
      text += "\n";
    }

    return NextResponse.json({ text });
  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { error: "Failed to parse PDF" },
      { status: 500 }
    );
  }
}