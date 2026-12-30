"use client";

import type { ReactNode } from "react";
import ImageResizer from "./ImageResizer";
import type { ExamSpec } from "@/data/exams";

type PhotoResizerProps = {
  examName?: string;
  initialSpec?: NonNullable<ExamSpec["photo"]>;
  seoContent?: ReactNode;
  breadcrumbs?: ReactNode;
};

export default function PhotoResizer(props: PhotoResizerProps) {
  return <ImageResizer kind="photo" {...props} />;
}
