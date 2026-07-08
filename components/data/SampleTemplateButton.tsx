"use client";

import { Download } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { templateToCsv, type ImportTemplate } from "@/lib/data/templates";
import { downloadText } from "@/lib/utils/download";

export function SampleTemplateButton({
  template,
  variant = "secondary",
  size = "sm",
  label,
}: {
  template: ImportTemplate;
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  label?: string;
}) {
  return (
    <Button
      variant={variant}
      size={size}
      onClick={() => downloadText(template.fileName, templateToCsv(template), "text/csv")}
    >
      <Download className="h-3.5 w-3.5" />
      {label ?? "Sample CSV"}
    </Button>
  );
}
