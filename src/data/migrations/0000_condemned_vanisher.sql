CREATE TABLE "alumnos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"apellido" text NOT NULL,
	"dni" text NOT NULL,
	"telefono" text NOT NULL,
	"es_menor" boolean DEFAULT false NOT NULL,
	"tutor_nombre" text,
	"tutor_dni" text,
	"tutor_telefono" text,
	"curso_id" uuid,
	"anio_lectivo" integer NOT NULL,
	"fecha_inscripcion" date NOT NULL,
	"activo" boolean DEFAULT true NOT NULL,
	"observaciones" text
);
--> statement-breakpoint
CREATE TABLE "categorias_gasto" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"activo" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "conceptos_pago" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"activo" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "configuracion" (
	"clave" text PRIMARY KEY NOT NULL,
	"valor" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "cursos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"activo" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "gastos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"fecha" date NOT NULL,
	"concepto" text NOT NULL,
	"monto" numeric(12, 2) NOT NULL,
	"categoria_id" uuid NOT NULL,
	"nota" text,
	"anulado" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"alumno_id" uuid NOT NULL,
	"anio_lectivo" integer NOT NULL,
	"tipo_id" uuid NOT NULL,
	"fecha" date NOT NULL,
	"nota" integer,
	"pendiente" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pagos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"alumno_id" uuid NOT NULL,
	"fecha" date NOT NULL,
	"mes_cuota" integer,
	"anio_cuota" integer,
	"concepto_id" uuid NOT NULL,
	"monto" numeric(12, 2) NOT NULL,
	"estado" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tipos_examen" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"nombre" text NOT NULL,
	"categoria" text NOT NULL,
	"activo" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
ALTER TABLE "alumnos" ADD CONSTRAINT "alumnos_curso_id_cursos_id_fk" FOREIGN KEY ("curso_id") REFERENCES "public"."cursos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gastos" ADD CONSTRAINT "gastos_categoria_id_categorias_gasto_id_fk" FOREIGN KEY ("categoria_id") REFERENCES "public"."categorias_gasto"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notas" ADD CONSTRAINT "notas_alumno_id_alumnos_id_fk" FOREIGN KEY ("alumno_id") REFERENCES "public"."alumnos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notas" ADD CONSTRAINT "notas_tipo_id_tipos_examen_id_fk" FOREIGN KEY ("tipo_id") REFERENCES "public"."tipos_examen"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_alumno_id_alumnos_id_fk" FOREIGN KEY ("alumno_id") REFERENCES "public"."alumnos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pagos" ADD CONSTRAINT "pagos_concepto_id_conceptos_pago_id_fk" FOREIGN KEY ("concepto_id") REFERENCES "public"."conceptos_pago"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "alumnos_dni_idx" ON "alumnos" USING btree ("dni");--> statement-breakpoint
CREATE UNIQUE INDEX "categorias_gasto_nombre_idx" ON "categorias_gasto" USING btree ("nombre");--> statement-breakpoint
CREATE UNIQUE INDEX "conceptos_pago_nombre_idx" ON "conceptos_pago" USING btree ("nombre");--> statement-breakpoint
CREATE UNIQUE INDEX "cursos_nombre_idx" ON "cursos" USING btree ("nombre");--> statement-breakpoint
CREATE UNIQUE INDEX "notas_alumno_anio_tipo_idx" ON "notas" USING btree ("alumno_id","anio_lectivo","tipo_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tipos_examen_nombre_idx" ON "tipos_examen" USING btree ("nombre");