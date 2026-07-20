require 'xcodeproj'

project_path = File.join(__dir__, 'BrainRot.xcodeproj')
project = Xcodeproj::Project.open(project_path)

project.targets.each do |target|
  next if target.name == 'BrainRot'

  target.build_configurations.each do |config|
    config.build_settings['PRODUCT_NAME'] = target.name
    config.build_settings['SWIFT_EMIT_LOC_STRINGS'] = 'YES'
    config.build_settings['CLANG_ENABLE_MODULES'] = 'YES'
  end

  puts "Fixed: #{target.name} -> PRODUCT_NAME = #{target.name}"
end

project.save
puts "✅ Project saved"
