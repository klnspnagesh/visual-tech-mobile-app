source 'https://rubygems.org'

# Pinned in .ruby-version; use chruby, rbenv or rvm to install it.
# Apple's system Ruby 2.6 is not supported: macOS 27 no longer ships the Bundler it needs.
ruby ">= 3.1"

# Exclude problematic versions of cocoapods and activesupport that causes build failures.
gem 'cocoapods', '>= 1.13', '!= 1.15.0', '!= 1.15.1'
gem 'activesupport', '>= 6.1.7.5', '!= 7.1.0'
gem 'xcodeproj', '< 1.26.0'
gem 'concurrent-ruby', '< 1.3.4'

# Ruby 3.4.0 has removed some libraries from the standard library.
gem 'bigdecimal'
gem 'logger'
gem 'benchmark'
gem 'mutex_m'