import { Link } from 'react-router-dom';

const features = [
  { title: 'Real-Time Collaboration', desc: 'See changes instantly as teammates update tasks — no refresh needed.', emoji: '⚡' },
  { title: 'Kanban Boards', desc: 'Organize work visually with customizable columns and drag-and-drop.', emoji: '📋' },
  { title: 'Task Management', desc: 'Set priorities, due dates, assignees, and labels on every task.', emoji: '✅' },
  { title: 'Team Workspaces', desc: 'Invite members via link and collaborate across multiple boards.', emoji: '👥' },
  { title: 'Dark & Light Mode', desc: 'Work comfortably in any environment with theme support.', emoji: '🌓' },
  { title: 'Secure & Private', desc: 'JWT auth with HTTP-only cookies keeps your data safe.', emoji: '🔒' },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-dark-950 text-white">
      {/* Nav */}
      <nav className="border-b border-dark-800 px-6 py-4 flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-primary-500 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <span className="font-bold text-xl">TaskFlow</span>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/login" className="text-dark-300 hover:text-white text-sm font-medium transition-colors px-4 py-2">
            Sign In
          </Link>
          <Link to="/register" className="btn-primary text-sm">
            Get Started Free
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 py-24 text-center">
        <div className="inline-flex items-center gap-2 bg-primary-500/10 border border-primary-500/20 rounded-full px-4 py-1.5 mb-6">
          <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
          <span className="text-primary-400 text-sm font-medium">Real-Time Collaborative</span>
        </div>
        <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
          Manage Projects
          <br />
          <span className="bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
            Together, in Real Time
          </span>
        </h1>
        <p className="text-dark-400 text-xl max-w-2xl mx-auto mb-10 leading-relaxed">
          TaskFlow is a Kanban-powered project manager where your whole team collaborates live.
          Create boards, assign tasks, and watch progress happen — all without refreshing.
        </p>
        <div className="flex items-center justify-center gap-4 flex-wrap">
          <Link to="/register" className="btn-primary text-base px-8 py-3">
            Start for Free →
          </Link>
          <Link to="/login" className="btn-secondary text-base px-8 py-3 !bg-dark-800 !text-white hover:!bg-dark-700">
            Sign In
          </Link>
        </div>

        {/* Hero mockup */}
        <div className="mt-16 max-w-5xl mx-auto">
          <div className="bg-dark-900 rounded-2xl border border-dark-700 overflow-hidden shadow-2xl">
            {/* Window chrome */}
            <div className="flex items-center gap-2 px-4 py-3 bg-dark-800 border-b border-dark-700">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <div className="w-3 h-3 rounded-full bg-yellow-500" />
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="ml-4 text-dark-500 text-sm">taskflow.app/boards/my-project</span>
            </div>
            {/* Kanban preview */}
            <div className="p-6 flex gap-4 overflow-x-auto">
              {['To Do', 'In Progress', 'Review', 'Completed'].map((col, i) => (
                <div key={col} className="flex-shrink-0 w-56">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold text-dark-300">{col}</span>
                    <span className="text-xs bg-dark-700 text-dark-400 rounded-full px-2 py-0.5">{[3,2,1,2][i]}</span>
                  </div>
                  <div className="space-y-2">
                    {Array.from({ length: [3,2,1,2][i] }).map((_, j) => (
                      <div key={j} className="bg-dark-800 border border-dark-600 rounded-lg p-3">
                        <div className={`h-2 rounded w-${['3/4','full','2/3','4/5'][j % 4]} bg-dark-600 mb-2`} />
                        <div className="h-2 rounded w-1/2 bg-dark-700" />
                        <div className="flex items-center justify-between mt-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${['bg-red-500/20 text-red-400','bg-yellow-500/20 text-yellow-400','bg-green-500/20 text-green-400'][j % 3]}`}>
                            {['Urgent','Medium','Low'][j % 3]}
                          </span>
                          <div className="w-5 h-5 rounded-full bg-primary-500/40" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <h2 className="text-3xl font-bold text-center mb-4">Everything your team needs</h2>
        <p className="text-dark-400 text-center mb-12">Built for speed, collaboration, and clarity.</p>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <div key={f.title} className="bg-dark-900 border border-dark-700 rounded-xl p-6 hover:border-primary-500/50 transition-colors">
              <div className="text-3xl mb-3">{f.emoji}</div>
              <h3 className="font-semibold text-white mb-2">{f.title}</h3>
              <p className="text-dark-400 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-6 py-20 text-center">
        <div className="bg-gradient-to-br from-primary-600 to-primary-800 rounded-2xl p-16">
          <h2 className="text-4xl font-bold mb-4">Ready to get organized?</h2>
          <p className="text-primary-200 mb-8">Join teams building better together with TaskFlow.</p>
          <Link to="/register" className="inline-flex items-center gap-2 bg-white text-primary-700 font-semibold px-8 py-3 rounded-xl hover:bg-primary-50 transition-colors">
            Create Free Account →
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-dark-800 px-6 py-8 text-center text-dark-500 text-sm">
        <p>© 2024 TaskFlow — Built with ❤️ for Code A Nova Internship</p>
      </footer>
    </div>
  );
}
