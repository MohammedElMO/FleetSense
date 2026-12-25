package com.fleetsense;

import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.*;
import java.math.BigDecimal;
import org.apache.pdfbox.pdmodel.*;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.graphics.image.LosslessFactory;

final class ContractPdf {
    private ContractPdf() {}

    // Render with Java's text layout so Arabic registrations and names retain their direction.
    static byte[] create(RentalAccess.Trip t,BigDecimal deposit) {
        var page=new BufferedImage(1240,1754,BufferedImage.TYPE_INT_RGB);
        var g=page.createGraphics();
        try {
            g.setRenderingHint(RenderingHints.KEY_TEXT_ANTIALIASING,RenderingHints.VALUE_TEXT_ANTIALIAS_ON);
            g.setColor(Color.WHITE);g.fillRect(0,0,1240,1754);
            g.setColor(new Color(0x173ca5));g.fillRect(0,0,1240,200);
            g.setColor(Color.WHITE);g.setFont(new Font("SansSerif",Font.BOLD,52));
            g.drawString("FleetSense   /   Rental agreement",76,116);
            g.setColor(new Color(0x132342));
            int y=285;
            for(String line:new String[]{
                "Reservation   "+t.id(),"Agency   "+t.office(),"Customer   "+t.customer(),
                "Vehicle and plate   "+t.car(),"Pickup   "+t.pickup()+"     /     Return   "+t.end(),
                "Rental charge   "+t.amount().toPlainString()+" MAD",
                "Refundable deposit at pickup   "+deposit.toPlainString()+" MAD",
                "The customer agrees to return the vehicle on the stated date.",
                "Pickup and return inspections record mileage, fuel and condition.",
                "Any deduction from the deposit must include a recorded reason.",
                "A simulated payment does not transfer funds.",
                "Agency signature                                          Customer signature",
                "_____________________                              _____________________",
                "Unsigned demonstration template. This document is not proof of payment."
            }) {
                String text=line.replaceAll("\\p{Cntrl}"," ");
                int size=30;
                do { g.setFont(new Font("SansSerif",Font.PLAIN,size--)); }
                while(g.getFontMetrics().stringWidth(text)>1088 && size>8);
                g.drawString(text,76,y);y+=99;
            }
        } finally { g.dispose(); }
        try(var pdf=new PDDocument();var out=new ByteArrayOutputStream()) {
            var sheet=new PDPage(PDRectangle.A4);
            pdf.addPage(sheet);
            try(var stream=new PDPageContentStream(pdf,sheet)) {
                stream.drawImage(LosslessFactory.createFromImage(pdf,page),0,0,
                    PDRectangle.A4.getWidth(),PDRectangle.A4.getHeight());
            }
            pdf.save(out);
            return out.toByteArray();
        } catch(IOException ex) { throw new UncheckedIOException(ex); }
    }
}
