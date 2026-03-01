Feature: STD Voice Form Automation
  In order to automate student report submission
  As a QA engineer
  I want to fill and submit the STD Voice form

  Scenario: Fill and submit STD voice form with valid data
    Given I open the STD voice form page
    When I fill the STD voice form with:
      | firstName    | Pragya                                                    |
      | lastName     | Kumar                                                     |
      | instructor   | Aditi Sharma                                              |
      | className    | Math 101                                                  |
      | enrollmentId | ENR-2026-001                                              |
      | message      | This is an automated submission from Cucumber Playwright. |
    And I submit the STD voice form
    Then the STD voice form should keep the entered values
    And the STD voice form action buttons should be visible
    When I download the filled PDF into "pdfdata" folder
    Then the downloaded PDF should contain the filled voice form values
