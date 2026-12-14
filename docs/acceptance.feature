
Feature: IssueFlow private issue tracking

  @B01
  Scenario: Create a valid issue
    Given a user is authenticated
    When the user creates an issue with valid details
    Then the issue should be created successfully
    And the default status should be OPEN
    And the default priority should be MEDIUM if omitted
    And the issue should appear in the user's issue list

  @B02
  Scenario Outline: Reject an invalid issue title
    Given a user is authenticated
    When the user submits a <title_type> title
    Then the API should return status 400
    And no issue should be created

    Examples:
      | title_type                 |
      | empty                      |
      | whitespace-only            |
      | longer than 120 characters |

  @B03
  Scenario Outline: Prevent unauthorized issue access
    Given User A owns an issue
    And User B is authenticated
    When User B attempts to <action> the issue
    Then the API should return status 404
    And the original issue should remain unchanged

    Examples:
      | action |
      | read   |
      | update |
      | delete |

  @B04
  Scenario: Search, filter and paginate issues
    Given an authenticated user owns multiple issues
    When the user applies search and filter parameters
    Then only matching issues owned by the user should appear
    And the results should follow the requested pagination

  @B05
  Scenario: Update and delete an issue
    Given an authenticated user owns an issue
    When the user updates the issue
    Then the changes should be persisted
    When the user deletes the issue
    Then the issue should no longer appear in the list
    And the dashboard statistics should be updated

  @B06
  Scenario: Prevent unauthenticated access
    Given a user is not authenticated
    When the user requests a protected API
    Then the API should return status 401

  @B07
  Scenario: Successful registration
    Given the email is not registered
    When the user submits valid registration details
    Then a new account should be created
    And the password should be stored as a hash
    And the API should return status 201

  @B08
  Scenario: Duplicate registration
    Given a user already exists with an email
    When another registration uses the same email
    Then the API should return status 409
    And no duplicate account should be created

  @B09
  Scenario: Successful login
    Given a registered user exists
    When the user submits valid credentials
    Then a database session should be created
    And an HTTP-only session cookie should be set

  @B10
  Scenario: Invalid login credentials
    Given a login request contains invalid credentials
    When the user attempts to log in
    Then the API should return status 401
    And a generic error message should be returned
    And no session should be created

  @B11
  Scenario: Successful logout
    Given a user has an active session
    When the user logs out
    Then the database session should be invalidated
    And the session cookie should be removed

  @B12
  Scenario: Expired session
    Given a user's session has expired
    When the user requests a protected API
    Then the API should return status 401

  @B13
  Scenario: Authentication rate limiting
    Given the authentication rate limit has been exceeded
    When another authentication request is submitted
    Then the API should return status 429

  @B14
  Scenario: Reject cross-origin mutations
    Given a request originates from an untrusted origin
    When the request attempts to modify application data
    Then the API should return status 403
    And no data should be modified

  @B15
  Scenario: Dashboard statistics
    Given an authenticated user owns multiple issues
    When the dashboard statistics are requested
    Then the total issue count should be correct
    And each status count should be correct
    And other users' issues should not be counted

  @B16
  Scenario: Clear private cache on logout
    Given a user has loaded their private issues
    When the user logs out
    Then the private client-side cache should be cleared
    And another user should not see the previous user's data
