import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getDb } from "@/lib/db";
import * as services from "@/lib/services";

// Thin server-function wrappers: validate input, then run the plain service function from
// src/lib/services.js (where the business logic lives and is unit-tested).
// There is no login, so no actor name is passed; each service records a role-based default
// (e.g. "District Officer", "Field Technician") in the audit log.
const dbOf = () => getDb();
const actorOf = () => undefined;

export const detectAnomalies = createServerFn({ method: "POST" })
  .validator(z.object({ stationId: z.string().optional() }))
  .handler(({ data }) => services.detectAnomalies(dbOf(), data, actorOf()));

export const injectDemoReading = createServerFn({ method: "POST" })
  .validator(
    z.object({
      stationId: z.string(),
      scenario: z.enum(["cyclone_drop", "temp_spike", "flatline", "drift"]),
    }),
  )
  .handler(({ data }) => services.injectDemoReading(dbOf(), data, actorOf()));

export const startVoiceCheck = createServerFn({ method: "POST" })
  .validator(
    z.object({
      stationId: z.string(),
      anomalyId: z.string().optional(),
      incidentId: z.string().optional(),
      language: z.string().optional(),
    }),
  )
  .handler(({ data }) => services.startVoiceCheck(dbOf(), data, actorOf()));

export const submitVoiceReply = createServerFn({ method: "POST" })
  .validator(
    z.object({
      callId: z.string(),
      replyText: z.string().min(1).max(500),
      inputMode: z.enum(["voice", "dtmf"]).optional(),
      confirmedLowConfidence: z.boolean().optional(),
    }),
  )
  .handler(({ data }) => services.submitVoiceReply(dbOf(), data, actorOf()));

export const correctTranscript = createServerFn({ method: "POST" })
  .validator(
    z.object({
      incidentId: z.string(),
      transcriptId: z.string().optional(),
      correctedText: z.string().min(2).max(500),
    }),
  )
  .handler(({ data }) => services.correctTranscript(dbOf(), data, actorOf()));

export const escalateCall = createServerFn({ method: "POST" })
  .validator(z.object({ callId: z.string(), reason: z.string().max(300).optional() }))
  .handler(({ data }) => services.escalateCall(dbOf(), data, actorOf()));

export const resolveIncident = createServerFn({ method: "POST" })
  .validator(
    z.object({
      incidentId: z.string(),
      action: z.enum(["confirm_weather", "confirm_fault", "close", "reopen"]),
      note: z.string().max(600).optional(),
    }),
  )
  .handler(({ data }) => services.resolveIncident(dbOf(), data, actorOf()));

export const updateTicket = createServerFn({ method: "POST" })
  .validator(
    z.object({
      ticketId: z.string(),
      status: z.enum(["open", "assigned", "resolved"]),
      notes: z.string().max(600).optional(),
      assignedTo: z.string().max(120).optional(),
    }),
  )
  .handler(({ data }) => services.updateTicket(dbOf(), data, actorOf()));

export const saveDetectionSettings = createServerFn({ method: "POST" })
  .validator(
    z.object({
      zThreshold: z.number().min(1.5).max(5),
      mediumThreshold: z.number().min(2).max(5.5),
      highThreshold: z.number().min(2.5).max(6),
      neighborRadiusKm: z.number().min(100).max(1500),
      confidenceReviewCutoff: z.number().min(0.3).max(0.95),
      autoQuarantineOnFault: z.boolean(),
    }),
  )
  .handler(({ data }) => services.saveDetectionSettings(dbOf(), data, actorOf()));

export const saveStation = createServerFn({ method: "POST" })
  .validator(
    z.object({
      id: z.string().optional(),
      code: z.string().min(2).max(20),
      name: z.string().min(2).max(80),
      district: z.string().min(2).max(80),
      latitude: z.number().min(5).max(40),
      longitude: z.number().min(65).max(100),
      caretaker_name: z.string().min(2).max(80),
      caretaker_contact: z.string().min(4).max(30),
      language: z.enum(["hindi", "marathi", "tamil", "english"]),
      status: z.enum(["normal", "watch", "alert", "maintenance"]),
    }),
  )
  .handler(({ data }) => services.saveStation(dbOf(), data, actorOf()));
