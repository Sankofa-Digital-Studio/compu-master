const n6GateIds = [
  "n6-module2-source",
  "n6-module3-answer-engine",
  "n6-module4-command-sim",
  "n6-module5-security",
];

describe("production critical application flows", () => {
  beforeEach(() => {
    cy.clearCookies();
    cy.clearLocalStorage();
  });

  it("loads public production routes and generated learner resources", () => {
    cy.request("/api/health").then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body.ok).to.eq(true);
    });

    cy.visit("/");
    cy.contains("Computer Practice N6").should("be.visible");
    cy.contains("Computer Practice N5").should("be.visible");

    cy.visit("/n5-gates");
    cy.contains("button", "Topic 5").click();
    cy.contains("Topic 5 Gate A").should("be.visible");
    cy.contains("Emerging Technology Scenario Control").should("be.visible");

    cy.visit("/n6-gates");
    cy.contains("N6 Live Gates For Recovery And Exam Execution").should("be.visible");
    cy.contains("Formula and Practical Recovery Control").should("be.visible");
    cy.contains("Leak: EXCEL_FUNCTIONS").should("be.visible");

    cy.visit("/resources/nated6-learner-gates");
    cy.contains("Nated 6 Source-Led Learner Gates").should("be.visible");
    cy.get("iframe").should("have.attr", "srcdoc").and("contain", "Sankofa N6 Source-Led Gates");
  });

  it("exposes N6 source-led gates through the live learner catalog", () => {
    cy.request("/api/intervention/catalog?subjectCode=n6").then((response) => {
      expect(response.status).to.eq(200);
      const assessments = response.body.subject.assessments;
      const assessmentIds = assessments.map((assessment) => assessment.id);

      n6GateIds.forEach((gateId) => {
        expect(assessmentIds).to.include(gateId);
        const gate = assessments.find((assessment) => assessment.id === gateId);
        expect(gate.status).to.eq("locked");
        expect(gate.applicationLabel).to.eq("NATED_6_SOURCE_LED");
        expect(gate.evidenceRequired).to.have.length.greaterThan(0);
        expect(gate.progressionSteps.join(" ")).to.include("ELIM 15");
        expect(gate.questions).to.have.length.greaterThan(0);
      });

      const assetIds = response.body.assets.map((asset) => asset.id);
      expect(assetIds).to.include("nated6-learner-gates");
      expect(assetIds).to.include("nated6-lecturer-pack");
      expect(assetIds).to.include("nated6-content-manifest");
    });

    cy.request("/api/intervention/assets/nated6-learner-gates").then((response) => {
      expect(response.status).to.eq(200);
      expect(response.headers["content-type"]).to.include("text/html");
      expect(response.body).to.include("Sankofa N6 Source-Led Gates");
      expect(response.body).to.include("Formula and Practical Recovery Control");
    });
  });

  it("protects student identity boundaries while allowing valid N6 access", () => {
    cy.request("/api/intervention/students?subjectCode=n6").then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body.identities).to.have.length.greaterThan(0);
      response.body.identities.forEach((identity) => {
        expect(identity.allocatedNumber).to.eq("");
        expect(identity.activeDeviceId).to.eq(undefined);
      });
    });

    cy.request({
      method: "POST",
      url: "/api/intervention/students",
      failOnStatusCode: false,
      body: {
        subjectCode: "n6",
        allocatedNumber: "N6001",
        accessCode: "WRONG-CODE",
        verificationAllocatedNumber: "WRONG-CODE",
        deviceId: `cypress-wrong-${Date.now()}`,
      },
    }).then((response) => {
      expect(response.status).to.eq(403);
      expect(response.body.error).to.eq("invalid_access_code");
    });

    cy.claimStudentProfile({
      subjectCode: "n6",
      allocatedNumber: "N6001",
      deviceId: `cypress-n6-${Date.now()}`,
    });

    cy.request("/api/intervention/catalog?subjectCode=n6").then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body.subject.assessments.map((assessment) => assessment.id)).to.include(
        "n6-module2-source"
      );
    });
  });

  it("records N6 source-led gate starts and submissions with telemetry for Modules 2-5", () => {
    const deviceId = `cypress-n6-attempt-${Date.now()}`;
    cy.claimStudentProfile({
      subjectCode: "n6",
      allocatedNumber: "N6001",
      deviceId,
    }).then((identity) => {
      n6GateIds.forEach((assessmentId, index) => {
        const startedAt = Date.now() - 90_000 - index * 1_000;
        const submittedAt = Date.now() - index * 500;

        cy.request({
          method: "POST",
          url: "/api/intervention/attempt",
          headers: {
            "idempotency-key": `cypress-start-${deviceId}-${assessmentId}`,
          },
          body: {
            subjectCode: "n6",
            assessmentId,
            studentCode: identity.studentCode,
            startedAt,
            endTime: startedAt + 45 * 60_000,
            answers: {},
            updatedAt: startedAt,
          },
        }).then((response) => {
          expect(response.status).to.eq(200);
        });

        cy.request({
          method: "POST",
          url: "/api/intervention/attempt",
          headers: {
            "idempotency-key": `cypress-submit-${deviceId}-${assessmentId}`,
          },
          body: {
            subjectCode: "n6",
            assessmentId,
            studentCode: identity.studentCode,
            startedAt,
            endTime: startedAt + 45 * 60_000,
            submittedAt,
            answers: {
              [`${assessmentId}-q1`]: 0,
              [`${assessmentId}-q2`]: 1,
              [`${assessmentId}-q3`]: 2,
            },
            score: 100,
            total: 3,
            result: {
              percent: 100,
              rawScore: 100,
              deductionTotal: 0,
              readinessBand: "exam_ready",
              rubricScores: [],
              deductions: [],
              recommendedFocus: [],
            },
            leakCounts: {},
            updatedAt: submittedAt,
          },
        }).then((response) => {
          expect(response.status).to.eq(200);
        });
      });

      cy.loginTeacher();
      n6GateIds.forEach((assessmentId) => {
        cy.request(
          `/api/intervention/events?studentCode=${identity.studentCode}&subjectCode=n6&assessmentId=${assessmentId}&limit=20`
        ).then((response) => {
          expect(response.status).to.eq(200);
          const eventNames = response.body.events.map((event) => event.eventName);
          expect(eventNames).to.include("gate_started");
          expect(eventNames).to.include("gate_submitted");
          const submitted = response.body.events.find(
            (event) => event.eventName === "gate_submitted"
          );
          expect(submitted.metadata.leakIdentifier).to.include(identity.studentCode);
          expect(submitted.metadata.leakIdentifier).to.include(assessmentId);
          expect(submitted.metadata.readinessBand).to.eq("exam_ready");
        });
      });
    });
  });

  it("allows teacher-only roster detail and admin readiness after teacher login", () => {
    cy.loginTeacher();

    cy.request("/api/intervention/students?subjectCode=n6").then((response) => {
      expect(response.status).to.eq(200);
      const firstN6 = response.body.identities.find((identity) => identity.subjectCode === "n6");
      expect(firstN6.allocatedNumber).to.match(/^N6/);
      expect(firstN6.studentCode).to.be.a("string");
      expect(firstN6.studentCode).to.not.eq("");
    });

    cy.request("/api/intervention/admin").then((response) => {
      expect(response.status).to.eq(200);
      expect(response.body.subjects.map((subject) => subject.code)).to.include("n6");
    });
  });
});
