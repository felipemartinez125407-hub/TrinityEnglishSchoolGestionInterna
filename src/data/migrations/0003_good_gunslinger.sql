ALTER TABLE "alumnos" ADD COLUMN "eliminado" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "alumnos" ADD COLUMN "anio_activacion" integer;--> statement-breakpoint
ALTER TABLE "alumnos" ADD COLUMN "mes_activacion" integer;