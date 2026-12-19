import { useState, type FormEvent, type ReactNode } from "react";
import { Navigate, useLocation, useNavigate, type Location } from "react-router";
import { useTranslation } from "react-i18next";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { AuthLayout } from "@/layouts/auth-layout";
import { AuthHeading } from "@/components/auth-heading";
import { CodeInput } from "@/components/code-input";
import { Field } from "@/components/field";
import { Notice } from "@/components/notice";
import { Splash } from "@/components/splash";
import { Button } from "@/components/ui/button";
import { useSession, useSetupStatus } from "@/hooks/use-session";
import { api, ApiError } from "@/lib/api";
import { hasRememberedPasskey, isCancelled, passkeysSupported, rememberPasskey, signWithPasskey } from "@/lib/passkey";
import { Fingerprint } from "lucide-react";

/**
 * Sign-in in two steps: name and password first, then the code. The api
 * still checks all three in one request, so a wrong password only shows
 * after the code; that keeps the server free of half-signed-in state. A
 * device with a passkey can skip all of it with the fingerprint.
 */
export function LoginPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const setup = useSetupStatus();
  const session = useSession();
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<1 | 2>(1);
  const from = (location.state as { from?: Location } | null)?.from;
  const login = useMutation({
    mutationFn: (entered: string) => api.login(name, password, entered),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["session"] });
      navigate(from ? `${from.pathname}${from.search}` : "/", { replace: true });
    },
    onError: () => setCode(""),
  });
  const passkey = useMutation({
    mutationFn: async () => api.loginWithPasskey(await signWithPasskey((await api.passkeyChallenge()).challenge)),
    onSuccess: async () => {
      rememberPasskey(true);
      await queryClient.invalidateQueries({ queryKey: ["session"] });
      navigate(from ? `${from.pathname}${from.search}` : "/", { replace: true });
    },
  });
  if (setup.isPending || session.isPending) {
    return <Splash />;
  }
  if (setup.data?.setup_required) {
    return <Navigate to="/setup" replace />;
  }
  if (session.data) {
    return <Navigate to="/" replace />;
  }
  const back = () => {
    login.reset();
    setCode("");
    setStep(1);
  };
  return (
    <AuthLayout step={{ current: step, total: 2 }}>
      {import.meta.env.VITE_DEMO === "true" && (
        <div className="fixed right-4 bottom-4 z-10 flex items-center gap-3 rounded-2xl border bg-card py-2 pr-2 pl-4 text-sm shadow-lg">
          <p className="text-muted-foreground">{t("login.demo")}</p>
          <Button type="button" size="sm" onClick={() => login.mutate("")} loading={login.isPending}>
            {t("login.demo_back")}
          </Button>
        </div>
      )}
      {step === 1 ? (
        <CredentialsStep
          name={name}
          password={password}
          onNameChange={setName}
          onPasswordChange={setPassword}
          onContinue={() => setStep(2)}
          passkey={passkeysSupported() && (
            <PasskeyLogin pending={passkey.isPending} error={passkey.error} onStart={() => passkey.mutate()} />
          )}
        />
      ) : (
        <CodeStep
          name={name}
          code={code}
          onCodeChange={setCode}
          onSubmit={(entered) => login.mutate(entered)}
          onBack={back}
          pending={login.isPending}
          error={login.error}
        />
      )}
    </AuthLayout>
  );
}

function CredentialsStep({
  name,
  password,
  onNameChange,
  onPasswordChange,
  onContinue,
  passkey,
}: {
  name: string;
  password: string;
  onNameChange: (name: string) => void;
  onPasswordChange: (password: string) => void;
  onContinue: () => void;
  passkey: ReactNode;
}) {
  const { t } = useTranslation();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onContinue();
  };
  return (
    <form onSubmit={submit} className="grid gap-6">
      <AuthHeading title={t("login.title")} />
      {hasRememberedPasskey() && passkey}
      <Field
        label={t("login.name")}
        value={name}
        onChange={(event) => onNameChange(event.target.value)}
        autoComplete="username"
        autoFocus
        required
      />
      <Field
        label={t("login.password")}
        type="password"
        value={password}
        onChange={(event) => onPasswordChange(event.target.value)}
        autoComplete="current-password"
        required
      />
      <Button type="submit" size="lg">
        {t("login.continue")}
      </Button>
      {!hasRememberedPasskey() && passkey}
    </form>
  );
}

/**
 * The fingerprint button, above the fields on a device that already holds
 * a passkey and below them elsewhere. A wrong passkey answers like a wrong
 * password; a closed prompt says nothing.
 */
function PasskeyLogin({ pending, error, onStart }: { pending: boolean; error: Error | null; onStart: () => void }) {
  const { t } = useTranslation();
  const errorCode = error instanceof ApiError ? error.code : undefined;
  return (
    <div className="grid gap-3">
      {error && !isCancelled(error) && (
        <Notice>{t(`login.errors.${errorCode}`, { defaultValue: t("login.passkey_failed") })}</Notice>
      )}
      <Button type="button" size="lg" variant="outline" loading={pending} onClick={onStart}>
        <Fingerprint />
        {t("login.passkey")}
      </Button>
    </div>
  );
}

function CodeStep({
  name,
  code,
  onCodeChange,
  onSubmit,
  onBack,
  pending,
  error,
}: {
  name: string;
  code: string;
  onCodeChange: (code: string) => void;
  onSubmit: (code: string) => void;
  onBack: () => void;
  pending: boolean;
  error: Error | null;
}) {
  const { t } = useTranslation();
  const errorCode = error instanceof ApiError ? error.code : undefined;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit(code);
  };
  return (
    <form onSubmit={submit} className="grid gap-6">
      <AuthHeading title={t("login.code_title")}>
        {t("login.code_intro", { name })}
      </AuthHeading>
      <CodeInput
        value={code}
        onChange={onCodeChange}
        onComplete={onSubmit}
        label={t("login.code")}
      />
      {error && (
        <Notice>
          {t(`login.errors.${errorCode}`, { defaultValue: t("common.error") })}
        </Notice>
      )}
      <div className="grid gap-2">
        <Button type="submit" size="lg" loading={pending} disabled={code.length < 6}>
          {t("login.submit")}
        </Button>
        <Button type="button" variant="ghost" onClick={onBack}>
          {t("login.back")}
        </Button>
      </div>
    </form>
  );
}