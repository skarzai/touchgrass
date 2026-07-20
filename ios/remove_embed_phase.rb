require 'xcodeproj'

project_path = File.join(__dir__, 'BrainRot.xcodeproj')
project = Xcodeproj::Project.open(project_path)

main_target = project.targets.find { |t| t.name == 'BrainRot' }

# Remove embed extension phase
embed = main_target.build_phases.find { |p| p.respond_to?(:name) && p.name == 'Embed App Extensions' }
if embed
  main_target.build_phases.delete(embed)
  puts "Removed 'Embed App Extensions' phase"
end

# Remove dependencies on extension targets
main_target.dependencies.each do |dep|
  if dep.target && (dep.target.name.include?('DeviceActivity'))
    main_target.dependencies.delete(dep)
    puts "Removed dependency on #{dep.target.name}"
  end
end

project.save
puts "✅ Saved — main app will build without extensions"
