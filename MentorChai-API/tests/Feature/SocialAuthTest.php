<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request as HttpRequest;
use Illuminate\Support\Facades\Http;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;
use Mockery;
use Mockery\MockInterface;
use Tests\TestCase;

class SocialAuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_unknown_provider_is_not_found(): void
    {
        $this->get('/auth/facebook/redirect')->assertNotFound();
        $this->get('/auth/facebook/callback')->assertNotFound();
    }

    public function test_redirect_stores_role_and_remember_in_session(): void
    {
        $provider = $this->mockProvider();
        $provider->shouldReceive('redirect')
            ->once()
            ->andReturn(redirect()->away('https://provider.example/authorize'));

        $this->get('/auth/google/redirect?role=mentor&remember=0')
            ->assertRedirect('https://provider.example/authorize')
            ->assertSessionHas('social_role', 'mentor')
            ->assertSessionHas('social_remember', false);
    }

    public function test_google_callback_creates_student_and_one_time_code_exchange_issues_token(): void
    {
        $provider = $this->mockProvider();
        $provider->shouldReceive('user')->once()->andReturn($this->socialUser([
            'id' => 'google-123',
            'email' => 'grace@example.com',
            'name' => 'Grace Hopper',
        ]));

        $response = $this->withSession(['social_role' => 'student', 'social_remember' => true])
            ->get('/auth/google/callback');

        $this->assertDatabaseHas('users', [
            'email' => 'grace@example.com',
            'name' => 'Grace Hopper',
            'role' => 'student',
            'password' => null,
        ]);
        $this->assertDatabaseHas('social_accounts', [
            'provider' => 'google',
            'provider_id' => 'google-123',
        ]);
        $this->assertDatabaseHas('student_profiles', [
            'user_id' => User::where('email', 'grace@example.com')->value('id'),
        ]);

        $location = $response->headers->get('Location');
        $this->assertNotNull($location);
        $this->assertStringStartsWith('http://localhost:5173/auth/callback?code=', $location);
        parse_str((string) parse_url($location, PHP_URL_QUERY), $query);
        $code = $query['code'];

        $exchange = $this->postJson('/api/v1/auth/social/exchange', ['code' => $code])
            ->assertOk()
            ->assertJsonPath('data.email', 'grace@example.com')
            ->assertJsonStructure(['data', 'token', 'token_type']);

        $this->withHeader('Authorization', 'Bearer '.$exchange->json('token'))
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', 'grace@example.com');

        // The code is single-use.
        $this->postJson('/api/v1/auth/social/exchange', ['code' => $code])
            ->assertUnprocessable();
    }

    public function test_callback_creates_mentor_profile_when_role_is_mentor(): void
    {
        $provider = $this->mockProvider();
        $provider->shouldReceive('user')->once()->andReturn($this->socialUser([
            'id' => 'google-456',
            'email' => 'mentor@example.com',
            'name' => 'Mentor Person',
        ]));

        $this->withSession(['social_role' => 'mentor', 'social_remember' => true])
            ->get('/auth/google/callback')
            ->assertRedirect();

        $this->assertDatabaseHas('users', ['email' => 'mentor@example.com', 'role' => 'mentor']);
        $this->assertDatabaseHas('mentor_profiles', [
            'user_id' => User::where('email', 'mentor@example.com')->value('id'),
        ]);
    }

    public function test_callback_links_existing_password_account_by_email(): void
    {
        $existing = User::factory()->mentor()->create([
            'email' => 'shared@example.com',
            'password' => bcrypt('password123'),
        ]);

        $provider = $this->mockProvider();
        $provider->shouldReceive('user')->once()->andReturn($this->socialUser([
            'id' => 'google-789',
            'email' => 'shared@example.com',
            'name' => 'Shared Person',
        ]));

        $this->withSession(['social_role' => 'student', 'social_remember' => true])
            ->get('/auth/google/callback')
            ->assertRedirect();

        $this->assertDatabaseCount('users', 1);
        $this->assertDatabaseHas('social_accounts', [
            'user_id' => $existing->id,
            'provider' => 'google',
            'provider_id' => 'google-789',
        ]);
        // Existing role/password are preserved.
        $this->assertSame('mentor', $existing->fresh()->role);
    }

    public function test_github_callback_resolves_email_from_emails_endpoint(): void
    {
        Http::fake([
            'api.github.com/user/emails*' => Http::response([
                ['email' => 'secondary@example.com', 'primary' => false, 'verified' => true],
                ['email' => 'primary@example.com', 'primary' => true, 'verified' => true],
            ]),
        ]);

        $provider = $this->mockProvider();
        $provider->shouldReceive('scopes')->andReturnSelf();
        $provider->shouldReceive('user')->once()->andReturn($this->socialUser([
            'id' => 'gh-1',
            'email' => null,
            'name' => 'Gh User',
            'token' => 'github-token',
        ]));

        $this->withSession(['social_role' => 'student', 'social_remember' => true])
            ->get('/auth/github/callback')
            ->assertRedirect();

        $this->assertDatabaseHas('users', ['email' => 'primary@example.com']);
        $this->assertDatabaseHas('social_accounts', ['provider' => 'github', 'provider_id' => 'gh-1']);

        Http::assertSent(fn (HttpRequest $request): bool => str_contains($request->url(), 'api.github.com/user/emails'));
    }

    public function test_github_callback_without_any_email_redirects_back_with_error(): void
    {
        Http::fake([
            'api.github.com/user/emails*' => Http::response([]),
        ]);

        $provider = $this->mockProvider();
        $provider->shouldReceive('user')->once()->andReturn($this->socialUser([
            'id' => 'gh-2',
            'email' => null,
            'name' => 'No Email',
            'token' => 'github-token',
        ]));

        $response = $this->get('/auth/github/callback');

        $response->assertRedirect();
        $this->assertStringContainsString('auth_error=social_email_missing', (string) $response->headers->get('Location'));
        $this->assertDatabaseCount('users', 0);
    }

    public function test_exchange_rejects_unknown_code(): void
    {
        $this->postJson('/api/v1/auth/social/exchange', ['code' => 'nope'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('code');
    }

    public function test_login_remember_me_controls_token_expiry(): void
    {
        $user = User::factory()->create([
            'email' => 'remember@example.com',
            'password' => bcrypt('password123'),
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'remember@example.com',
            'password' => 'password123',
        ])->assertOk();

        $shortToken = $user->tokens()->latest('id')->first();
        $this->assertNotNull($shortToken->expires_at);
        $this->assertLessThan(2, now()->diffInDays($shortToken->expires_at));

        $this->postJson('/api/v1/auth/login', [
            'email' => 'remember@example.com',
            'password' => 'password123',
            'remember' => true,
        ])->assertOk();

        $longToken = $user->tokens()->latest('id')->first();
        $this->assertNotNull($longToken->expires_at);
        $this->assertGreaterThan(28, now()->diffInDays($longToken->expires_at));
    }

    public function test_social_only_user_cannot_password_login(): void
    {
        User::factory()->create([
            'email' => 'socialonly@example.com',
            'password' => null,
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'socialonly@example.com',
            'password' => 'password123',
        ])->assertUnprocessable();
    }

    private function mockProvider(): MockInterface
    {
        $provider = Mockery::mock();

        Socialite::shouldReceive('driver')
            ->andReturn($provider);

        return $provider;
    }

    /**
     * @param  array{id: string, email: ?string, name: ?string, token?: string}  $data
     */
    private function socialUser(array $data): SocialiteUser
    {
        $user = new SocialiteUser;
        $user->id = $data['id'];
        $user->email = $data['email'];
        $user->name = $data['name'];
        $user->nickname = $data['name'];
        $user->avatar = 'https://example.com/avatar.png';
        $user->token = $data['token'] ?? 'access-token';

        return $user;
    }
}
