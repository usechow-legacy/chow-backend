import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { Admin } from 'src/admins/entities';
import { AdminDecorator } from 'src/utils/admin.decorator';
import { AuthService } from './auth.service';
import {
  ForgotPasswordDto,
  ResetPasswordDto,
  LoginDto,
  SignupDto,
  VerifyEmailDto,
  SendVerifyEmailDto,
} from './dto';
import { AtGuard, RtGuard } from './guards';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('signup')
  @HttpCode(HttpStatus.NO_CONTENT)
  signup(@Body() signupDto: SignupDto) {
    return this.authService.signup(signupDto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() loginDto: LoginDto) {
    return this.authService.login(loginDto);
  }

  @Post('send-verify-email')
  @HttpCode(HttpStatus.OK)
  sendVerifyEmail(@Body() sendVerifyEmailDto: SendVerifyEmailDto) {
    return this.authService.sendVerifyEmail(sendVerifyEmailDto.email);
  }

  @Post('verify-email')
  @HttpCode(HttpStatus.OK)
  verifyEmail(@Body() verifyEmailDto: VerifyEmailDto) {
    return this.authService.verifyEmail(verifyEmailDto);
  }

  @Post('logout')
  @UseGuards(AtGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@AdminDecorator() admin: Admin) {
    return this.authService.logout(admin.id, admin.client_id);
  }

  @Post('refresh')
  @UseGuards(RtGuard)
  @HttpCode(HttpStatus.OK)
  refresh(@AdminDecorator() admin: Admin) {
    return this.authService.refresh(admin);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  forgotPassword(@Body() forgotPasswordDto: ForgotPasswordDto) {
    return this.authService.sendResetPasswordEmail(forgotPasswordDto);
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  resetPassword(@Body() resetPasswordDto: ResetPasswordDto) {
    return this.authService.assignNewPassword(resetPasswordDto);
  }
}
