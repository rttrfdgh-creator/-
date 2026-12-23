import { AppShell } from './components/AppShell';
import { ConfettiBurst } from './components/ConfettiBurst';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AchievementsView } from './components/views/AchievementsView';
import { CertificatesView } from './components/views/CertificatesView';
import { ExercisesView } from './components/views/ExercisesView';
import { FinalReportView } from './components/views/FinalReportView';
import { FlashcardsView } from './components/views/FlashcardsView';
import { HomeView } from './components/views/HomeView';
import { HonorBoardView } from './components/views/HonorBoardView';
import { IdeasView } from './components/views/IdeasView';
import { ImpactView } from './components/views/ImpactView';
import { LibraryView } from './components/views/LibraryView';
import { PlanView } from './components/views/PlanView';
import { ReferenceView } from './components/views/ReferenceView';
import { RegisterView } from './components/views/RegisterView';
import { Science3DLabView } from './components/views/Science3DLabView';
import { TahsiliBagView } from './components/views/TahsiliBagView';
import { TeacherPortalView } from './components/views/TeacherPortalView';
import { VirtualLabView } from './components/views/VirtualLabView';
import { useAppStore } from './store/useAppStore';

export default function App() {
  const store = useAppStore();

  return (
    <ErrorBoundary>
      <ConfettiBurst triggerKey={store.confettiKey} />
      <AppShell
        activeTab={store.tab}
        onSelectTab={store.setTab}
        student={store.currentStudent}
        darkMode={store.darkMode}
        onToggleDark={store.toggleDarkMode}
      >
        {store.tab === 'home' && (
          <HomeView
            student={store.currentStudent}
            allStudents={store.allStudents}
            onSelectSubject={store.setSubject}
            onNavigate={store.setTab}
          />
        )}

        {store.tab === 'reg' && (
          <RegisterView
            student={store.currentStudent}
            allStudents={store.allStudents}
            authUser={store.authUser}
            cloudLoading={store.cloudLoading}
            cloudError={store.cloudError}
            onSignInGoogle={store.signInWithGoogle}
            onSignOutGoogle={store.signOutGoogle}
            onRefreshCloud={store.refreshCloudData}
            onRegister={store.registerStudent}
            onSwitch={store.switchStudent}
            onLogout={store.logoutStudent}
            onNavigate={store.setTab}
          />
        )}

        {store.tab === 'ex' && (
          <ExercisesView
            student={store.currentStudent}
            subject={store.subject}
            onSelectSubject={store.setSubject}
            onAnswer={store.answerQuestion}
            onRetakeSkill={store.retakeSkill}
            onNavigate={store.setTab}
          />
        )}

        {store.tab === 'bag' && (
          <TahsiliBagView
            student={store.currentStudent}
            subject={store.subject}
            onSelectSubject={store.setSubject}
            onRecordMock={store.recordMockAttempt}
            onNavigate={store.setTab}
          />
        )}

        {store.tab === 'plan' && (
          <PlanView
            student={store.currentStudent}
            subject={store.subject}
            onSelectSubject={store.setSubject}
          />
        )}

        {store.tab === 'me' && (
          <AchievementsView
            student={store.currentStudent}
            allStudents={store.allStudents}
            subject={store.subject}
            onSelectSubject={store.setSubject}
            onNavigate={store.setTab}
          />
        )}

        {store.tab === 'vlab' && (
          <VirtualLabView
            subject={store.subject}
            onSelectSubject={store.setSubject}
          />
        )}

        {store.tab === 'xlab' && <Science3DLabView />}

        {store.tab === 'lib' && (
          <LibraryView
            subject={store.subject}
            onSelectSubject={store.setSubject}
          />
        )}

        {store.tab === 'ref' && (
          <ReferenceView
            subject={store.subject}
            onSelectSubject={store.setSubject}
          />
        )}

        {store.tab === 'cards' && (
          <FlashcardsView
            student={store.currentStudent}
            subject={store.subject}
            onSelectSubject={store.setSubject}
            onMarkCard={store.setFlashcardStatus}
          />
        )}

        {store.tab === 'idea' && (
          <IdeasView
            student={store.currentStudent}
            subject={store.subject}
            onSelectSubject={store.setSubject}
            onSaveNote={store.saveIdeaNote}
          />
        )}

        {store.tab === 'cert' && (
          <CertificatesView
            student={store.currentStudent}
            allStudents={store.allStudents}
            subject={store.subject}
            onSelectSubject={store.setSubject}
            onNavigate={store.setTab}
          />
        )}

        {store.tab === 'honor' && (
          <HonorBoardView
            allStudents={store.allStudents}
            currentKey={store.currentStudent?.key ?? null}
            cloudSignedIn={Boolean(store.authUser?.emailVerified)}
            cloudLoading={store.cloudLoading}
            onSignInGoogle={store.signInWithGoogle}
            onRefreshCloud={store.refreshCloudData}
          />
        )}

        {store.tab === 'imp' && <ImpactView student={store.currentStudent} />}

        {store.tab === 'rep' && (
          <FinalReportView
            student={store.currentStudent}
            allStudents={store.allStudents}
          />
        )}

        {store.tab === 't' && (
          <TeacherPortalView
            authenticated={store.teacherAuth}
            allStudents={store.allStudents}
            authUser={store.authUser}
            isAdminUser={store.isAdminUser}
            cloudLoading={store.cloudLoading}
            cloudError={store.cloudError}
            onSignInGoogle={store.signInWithGoogle}
            onRefreshCloud={store.refreshCloudData}
            onLogin={store.loginTeacher}
            onLogout={store.logoutTeacher}
            onDeleteStudent={store.deleteStudent}
          />
        )}
      </AppShell>
    </ErrorBoundary>
  );
}
