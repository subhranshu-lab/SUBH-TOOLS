"use client";

import type { ReactNode } from "react";
import ImageResizer from "./ImageResizer";
import type { ExamSpec } from "@/data/exams";

type SignatureResizerProps = {
  examName?: string;
  initialSpec?: NonNullable<ExamSpec["signature"]>;
  seoContent?: ReactNode;
  breadcrumbs?: ReactNode;
};

export default function SignatureResizer(props: SignatureResizerProps) {
  return <ImageResizer kind="signature" {...props} />;
}
