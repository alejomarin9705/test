import jsPDF from 'jspdf';
import { PlatformRecommendation } from '@/contexts/RecommendationsContext';

export const getDominantSentiment = (summary: {
  positivo: number;
  negativo: number;
  neutral: number;
}): 'positivo' | 'neutral' | 'negativo' => {
  if (summary.positivo >= summary.negativo && summary.positivo >= summary.neutral) return 'positivo';
  if (summary.negativo >= summary.positivo && summary.negativo >= summary.neutral) return 'negativo';
  return 'neutral';
};

export const downloadRecommendationPDF = (
  platform: string, 
  rec: PlatformRecommendation,
  toastFn: (props: any) => void
) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 20;
    const maxWidth = pageWidth - margin * 2;
    let yPosition = 20;

    // Título principal
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text(`Recomendación ${platform}`, margin, yPosition);
    yPosition += 15;

    // Fecha de generación
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generado: ${new Date().toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })}`, margin, yPosition);
    yPosition += 15;

    // Video analizado (solo YouTube)
    if (platform === 'YouTube' && rec.videoTitle) {
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('Video analizado:', margin, yPosition);
      yPosition += 7;
      doc.setFont('helvetica', 'normal');
      const videoLines = doc.splitTextToSize(rec.videoTitle, maxWidth);
      doc.text(videoLines, margin, yPosition);
      yPosition += videoLines.length * 6 + 10;
    }

    // Estado y porcentaje
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`Estado: ${rec.status.toUpperCase()} (${rec.percentage}% del volumen)`, margin, yPosition);
    yPosition += 15;

    // Análisis
    doc.setFont('helvetica', 'bold');
    doc.text('Análisis:', margin, yPosition);
    yPosition += 7;
    doc.setFont('helvetica', 'normal');
    const analysisLines = doc.splitTextToSize(rec.analysis, maxWidth);
    doc.text(analysisLines, margin, yPosition);
    yPosition += analysisLines.length * 6 + 10;

    // Alerta si existe
    if (rec.alert && rec.alert.trim() !== '') {
      // Verificar si necesitamos nueva página
      if (yPosition > doc.internal.pageSize.getHeight() - 40) {
        doc.addPage();
        yPosition = 20;
      }
      doc.setFont('helvetica', 'bold');
      doc.text('⚠ Alerta:', margin, yPosition);
      yPosition += 7;
      doc.setFont('helvetica', 'normal');
      const alertLines = doc.splitTextToSize(rec.alert, maxWidth);
      doc.text(alertLines, margin, yPosition);
      yPosition += alertLines.length * 6 + 10;
    }

    // Acciones recomendadas
    if (rec.actions && rec.actions.length > 0) {
      // Verificar si necesitamos nueva página
      if (yPosition > doc.internal.pageSize.getHeight() - 40) {
        doc.addPage();
        yPosition = 20;
      }
      doc.setFont('helvetica', 'bold');
      doc.text('Acciones recomendadas:', margin, yPosition);
      yPosition += 10;
      doc.setFont('helvetica', 'normal');
      rec.actions.forEach((action, index) => {
        const actionLines = doc.splitTextToSize(`${index + 1}. ${action}`, maxWidth - 10);

        // Verificar si necesitamos nueva página
        if (yPosition + actionLines.length * 6 > doc.internal.pageSize.getHeight() - 20) {
          doc.addPage();
          yPosition = 20;
        }
        doc.text(actionLines, margin, yPosition);
        yPosition += actionLines.length * 6 + 5;
      });
    }

    // Descargar el PDF
    const fileName = `recomendacion-${platform.toLowerCase()}-${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
    toastFn({
      title: "PDF descargado",
      description: `Recomendación de ${platform} guardada como ${fileName}`
    });
};
