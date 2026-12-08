import { useState, type FormEvent, type ReactNode } from "react";
import { Navigate, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AuthLayout } from "@/layouts/auth-layout";
import { AuthHeading } from "@/components/auth-heading";
import { CodeInput } from "@/components/code-input";
import { CommandLine } from "@/components/command-line";
import { Field } from "@/components/field";
import { SetupCodeInput } from "@/components/setup-code-input";
import { Notice } from "@/components/notice";
import { Splash } from "@/components/splash";
import { Button } from "@/components/ui/button";
import { useSetupStatus } from "@/hooks/use-session";
import { api, ApiError, type SetupAnswer } from "@/lib/api";

type SetupStep = 1 | 2 | 3 | 4;

/**
 * First setup, one thing per step: the setup code from the server log, the
 * account, the authenticator app, then a code from it. The setup code is
 * checked right away; should it still be refused with the account, the
 * owner lands back on the first step with the error. Once the account
 * exists there is no way back past it, because the api has already handed
 * out the key.
 */
export function SetupPage() {
  const setup = useSetupStatus();
  const [step, setStep] = useState<SetupStep>(1);
  const [setupCode, setSetupCode] = useState("");
  const [codeError, setCodeError] = useState<Error | null>(null);
  const check = useMutation({
    mutationFn: () => api.checkSetupCode(setupCode),
    onSuccess: () => setStep(2),
  });
  const [answer, setAnswer] = useState<SetupAnswer | null>(null);
  if (setup.isPending) {
    return <Splash />;
  }
  if (!setup.data?.setup_required) {
    return <Navigate to="/login" replace />;
  }
  const rejectSetupCode = (error: Error) => {
    check.reset();
    setCodeError(error);
    setStep(1);
  };
  const created = (created: SetupAnswer) => {
    setAnswer(created);
    setStep(3);
  };
  return (
    <AuthLayout step={{ current: step, total: 4 }}>
      {step === 1 && (
        <SetupCodeStep
          setupCode={setupCode}
          onChange={setSetupCode}
          error={check.error ?? codeError}
          pending={check.isPending}
          onContinue={() => {
            setCodeError(null);
            check.mutate();
          }}
        />
      )}
      {step === 2 && (
        <AccountStep
          setupCode={setupCode}
          onCreated={created}
          onWrongSetupCode={rejectSetupCode}
          onBack={() => setStep(1)}
        />
      )}
      {step === 3 && answer && (
        <ScanStep answer={answer} onContinue={() => setStep(4)} />
      )}
      {step === 4 && (
        <ConfirmStep setupCode={setupCode} onBack={() => setStep(3)} />
      )}
    </AuthLayout>
  );
}

function SetupCodeStep({
  setupCode,
  onChange,
  error,
  pending,
  onContinue,
}: {
  setupCode: string;
  onChange: (code: string) => void;
  error: Error | null;
  pending: boolean;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  return (
    <StepForm onSubmit={onContinue}>
      <AuthHeading title={t("setup.title")}>{t("setup.intro")}</AuthHeading>
      <div className="grid gap-2">
        <span className="text-sm font-medium">{t("setup.code_where")}</span>
        <CommandLine command="docker compose logs api | grep setup" />
      </div>
      <div className="grid gap-2">
        <span className="text-sm font-medium">{t("setup.code")}</span>
        <SetupCodeInput
          value={setupCode}
          onChange={onChange}
          onComplete={onContinue}
          label={t("setup.code")}
        />
      </div>
      {error && <ErrorText error={error} />}
      <Button
        type="submit"
        size="lg"
        loading={pending}
        disabled={setupCode.length < 12}
      >
        {t("setup.continue")}
      </Button>
    </StepForm>
  );
}

function AccountStep({
  setupCode,
  onCreated,
  onWrongSetupCode,
  onBack,
}: {
  setupCode: string;
  onCreated: (answer: SetupAnswer) => void;
  onWrongSetupCode: (error: Error) => void;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const create = useMutation({
    mutationFn: () => api.setup(setupCode, name, password),
    onSuccess: onCreated,
    onError: (error) =>
      error instanceof ApiError && error.code === 1002 && onWrongSetupCode(error),
  });
  return (
    <StepForm onSubmit={() => create.mutate()}>
      <AuthHeading title={t("setup.account_title")}>
        {t("setup.account_intro")}
      </AuthHeading>
      <Field
        label={t("setup.name")}
        value={name}
        onChange={(event) => setName(event.target.value)}
        autoComplete="username"
        maxLength={64}
        autoFocus
        required
      />
      <Field
        label={t("setup.password")}
        hint={t("setup.password_hint")}
        type="password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        autoComplete="new-password"
        minLength={12}
        maxLength={256}
        required
      />
      {create.error && <ErrorText error={create.error} />}
      <StepButtons onBack={onBack}>
        <Button type="submit" size="lg" loading={create.isPending}>
          {t("setup.create")}
        </Button>
      </StepButtons>
    </StepForm>
  );
}

function ScanStep({
  answer,
  onContinue,
}: {
  answer: SetupAnswer;
  onContinue: () => void;
}) {
  const { t } = useTranslation();
  return (
    <StepForm onSubmit={onContinue}>
      <AuthHeading title={t("setup.totp_title")}>
        {t("setup.totp_intro")}
      </AuthHeading>
      <img
        src={answer.qr_code}
        alt={t("setup.totp_qr")}
        className="size-52 justify-self-center rounded-2xl border border-line bg-white p-3 [image-rendering:pixelated]"
      />
      <details className="group text-sm">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
          {t("setup.totp_manual")}
        </summary>
        <code className="figures mt-2 block rounded-xl bg-raised px-3 py-2 font-medium break-all select-all">
          {answer.totp_secret.match(/.{1,4}/g)?.join(" ")}
        </code>
      </details>
      <Button type="submit" size="lg" autoFocus>
        {t("setup.scanned")}
      </Button>
    </StepForm>
  );
}

function ConfirmStep({
  setupCode,
  onBack,
}: {
  setupCode: string;
  onBack: () => void;
}) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [code, setCode] = useState("");
  const confirm = useMutation({
    mutationFn: (entered: string) => api.confirmSetup(setupCode, entered),
    onError: () => setCode(""),
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      navigate("/", { replace: true });
    },
  });
  return (
    <StepForm onSubmit={() => confirm.mutate(code)}>
      <AuthHeading title={t("setup.confirm_title")}>
        {t("setup.confirm_intro")}
      </AuthHeading>
      <CodeInput
        value={code}
        onChange={setCode}
        onComplete={(entered) => confirm.mutate(entered)}
        label={t("setup.totp_code")}
      />
      {confirm.error && <ErrorText error={confirm.error} />}
      <StepButtons onBack={onBack}>
        <Button
          type="submit"
          size="lg"
          loading={confirm.isPending}
          disabled={code.length < 6}
        >
          {t("setup.finish")}
        </Button>
      </StepButtons>
    </StepForm>
  );
}

function StepForm({
  onSubmit,
  children,
}: {
  onSubmit: () => void;
  children: ReactNode;
}) {
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };
  return (
    <form onSubmit={submit} className="grid gap-6">
      {children}
    </form>
  );
}

function StepButtons({
  onBack,
  children,
}: {
  onBack: () => void;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <div className="grid gap-2">
      {children}
      <Button type="button" variant="ghost" onClick={onBack}>
        {t("setup.back")}
      </Button>
    </div>
  );
}

function ErrorText({ error }: { error: Error }) {
  const { t } = useTranslation();
  const code = error instanceof ApiError ? error.code : undefined;
  return (
    <Notice>
      {t(`setup.errors.${code}`, { defaultValue: t("common.error") })}
    </Notice>
  );
}