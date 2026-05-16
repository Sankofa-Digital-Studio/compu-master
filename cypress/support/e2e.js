Cypress.Commands.add("loginTeacher", () => {
  cy.request({
    method: "POST",
    url: "/api/teacher-access",
    body: {
      pin: "SANKOFA2040",
    },
  }).its("status").should("eq", 200);
});

Cypress.Commands.add("claimStudentProfile", ({ subjectCode, allocatedNumber, deviceId }) => {
  return cy.request({
    method: "POST",
    url: "/api/intervention/students",
    body: {
      subjectCode,
      allocatedNumber,
      accessCode: allocatedNumber,
      deviceId,
      verificationAllocatedNumber: allocatedNumber,
    },
  }).then((response) => {
    expect(response.status).to.eq(200);
    expect(response.body.identity.studentCode).to.be.a("string");
    expect(response.body.identity.studentCode).to.not.eq("");
    expect(response.body.identity.subjectCode).to.eq(subjectCode);
    return response.body.identity;
  });
});
