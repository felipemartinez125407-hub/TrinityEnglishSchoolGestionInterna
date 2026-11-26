ALTER TABLE "cursos" ADD COLUMN "monto_cuota" numeric(12, 2);--> statement-breakpoint
ALTER TABLE "pagos" ADD COLUMN "es_generada" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "pagos_alumno_anio_mes_generada_idx" ON "pagos" USING btree ("alumno_id","anio_cuota","mes_cuota") WHERE "pagos"."es_generada";